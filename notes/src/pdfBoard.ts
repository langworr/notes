import { Box, Editor, createShapeId } from 'tldraw'
import { PDFDocument } from 'pdf-lib'
import * as pdfjsLib from 'pdfjs-dist'
import { A4_300_DPI } from './A4Background'

// Configura il worker di PDF.js per Vite
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
	'pdfjs-dist/build/pdf.worker.min.mjs',
	import.meta.url
).toString()

// Dimensioni A4 standard in punti PDF (72 dpi): 210mm x 297mm
const A4_WIDTH_PT = 595.28
const A4_HEIGHT_PT = 841.89
const A4_MARGIN_PT = 24

export interface ImportedPdfPageMeta {
	pageNumber: number
	bounds: { x: number; y: number; w: number; h: number }
	pdfWidthPt: number
	pdfHeightPt: number
}

export interface ImportedPdfState {
	fileName: string
	bytes: Uint8Array
	pages: ImportedPdfPageMeta[]
}

// Mappa in memoria per lavagna (chiave: persistenceKey o 'default')
const importedPdfsByBoard = new Map<string, ImportedPdfState>()

export function getBoardKey(editor: Editor): string {
	return (editor as unknown as { persistenceKey?: string }).persistenceKey || 'default'
}

export async function importPdfToBoard(editor: Editor, file: File): Promise<void> {
	const arrayBuffer = await file.arrayBuffer()
	const originalBytes = new Uint8Array(arrayBuffer.slice(0))

	const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) })
	const pdfDoc = await loadingTask.promise

	const viewportBounds = editor.getViewportPageBounds()
	const startX = viewportBounds.x + 40
	let currentY = viewportBounds.y + 40
	const gapY = 32
	const targetWidth = 794

	const pagesMeta: ImportedPdfPageMeta[] = []
	const shapesToCreate: Parameters<Editor['createShapes']>[0] = []

	for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
		const page = await pdfDoc.getPage(pageNum)
		const unscaledViewport = page.getViewport({ scale: 1 })
		const scale = targetWidth / unscaledViewport.width
		const scaledViewport = page.getViewport({ scale })

		const canvas = document.createElement('canvas')
		canvas.width = Math.ceil(scaledViewport.width)
		canvas.height = Math.ceil(scaledViewport.height)
		const ctx = canvas.getContext('2d')
		if (!ctx) continue

		await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise
		const dataUrl = canvas.toDataURL('image/png')

		const w = scaledViewport.width
		const h = scaledViewport.height
		const x = startX
		const y = currentY

		const assetId = `asset:pdf-page-${Date.now()}-${pageNum}` as any
		const shapeId = createShapeId()

		editor.createAssets([
			{
				id: assetId,
				type: 'image',
				typeName: 'asset',
				props: {
					name: `${file.name}-p${pageNum}.png`,
					src: dataUrl,
					w,
					h,
					mimeType: 'image/png',
					isAnimated: false,
				},
				meta: {},
			},
		])

		shapesToCreate.push({
			id: shapeId,
			type: 'image',
			x,
			y,
			isLocked: true,
			props: {
				assetId,
				w,
				h,
			},
		})

		pagesMeta.push({
			pageNumber: pageNum,
			bounds: { x, y, w, h },
			pdfWidthPt: unscaledViewport.width,
			pdfHeightPt: unscaledViewport.height,
		})

		currentY += h + gapY
	}

	if (shapesToCreate.length > 0) {
		editor.createShapes(shapesToCreate)
		const first = pagesMeta[0].bounds
		editor.zoomToBounds(new Box(first.x, first.y, first.w, Math.min(first.h, 900)), {
			animation: { duration: 250 },
		})
	}

	importedPdfsByBoard.set(getBoardKey(editor), {
		fileName: file.name,
		bytes: originalBytes,
		pages: pagesMeta,
	})
}

function downloadPdfBytes(bytes: Uint8Array, filename: string): void {
	const blob = new Blob([bytes], { type: 'application/pdf' })
	const url = URL.createObjectURL(blob)
	const link = document.createElement('a')
	link.href = url
	link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`
	link.click()
	URL.revokeObjectURL(url)
}

async function shapeIdsInBounds(editor: Editor, bounds: Box): Promise<string[]> {
	const shapeIds = editor.getCurrentPageShapeIds()
	const ids: string[] = []
	for (const id of shapeIds) {
		const shape = editor.getShape(id)
		if (!shape || shape.isLocked) continue
		const shapeBounds = editor.getShapePageBounds(id)
		if (shapeBounds && bounds.collides(shapeBounds)) {
			ids.push(id)
		}
	}
	return ids
}

// Calcola dimensioni e posizione centrata all'interno di un foglio A4 mantenendo le proporzioni
function fitInsideA4(contentW: number, contentH: number) {
	const maxW = A4_WIDTH_PT - A4_MARGIN_PT * 2
	const maxH = A4_HEIGHT_PT - A4_MARGIN_PT * 2
	const ratio = Math.min(maxW / Math.max(contentW, 1), maxH / Math.max(contentH, 1))
	const drawW = contentW * ratio
	const drawH = contentH * ratio
	const x = (A4_WIDTH_PT - drawW) / 2
	const y = (A4_HEIGHT_PT - drawH) / 2
	return { x, y, width: drawW, height: drawH }
}

export async function exportBoardAsPdf(editor: Editor): Promise<void> {
	const boardKey = getBoardKey(editor)
	const importedPdf = importedPdfsByBoard.get(boardKey)
	const currentShapeIds = Array.from(editor.getCurrentPageShapeIds())

	// Caso A: PDF importato -> timbra le annotazioni sulle pagine del PDF originale
	if (importedPdf && importedPdf.pages.length > 0 && currentShapeIds.length > 0) {
		const pdfDoc = await PDFDocument.load(importedPdf.bytes)
		const pdfPages = pdfDoc.getPages()

		for (const pageMeta of importedPdf.pages) {
			const pdfPage = pdfPages[pageMeta.pageNumber - 1]
			if (!pdfPage) continue

			const pageBox = new Box(
				pageMeta.bounds.x,
				pageMeta.bounds.y,
				pageMeta.bounds.w,
				pageMeta.bounds.h
			)
			const annotationIds = await shapeIdsInBounds(editor, pageBox)
			if (annotationIds.length === 0) continue

			const exported = await editor.toImage(annotationIds, {
				format: 'png',
				bounds: pageBox,
				background: false,
				pixelRatio: 2,
			})

			const res = await fetch(
				exported.blob ? URL.createObjectURL(exported.blob) : (exported as any).url
			)
			const pngBytes = new Uint8Array(await res.arrayBuffer())
			const pngImage = await pdfDoc.embedPng(pngBytes)

			const { width, height } = pdfPage.getSize()
			pdfPage.drawImage(pngImage, {
				x: 0,
				y: 0,
				width,
				height,
			})
		}

		const outBytes = await pdfDoc.save()
		const baseName = importedPdf.fileName.replace(/\.pdf$/i, '')
		downloadPdfBytes(outBytes, `${baseName}-annotato.pdf`)
		return
	}

	// Caso B: lavagna vuota o libera -> usa esattamente a4RefBox senza espandere i bounds
	const pdfDoc = await PDFDocument.create()
	const page = pdfDoc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT])
	const a4RefBox = new Box(A4_300_DPI.x, A4_300_DPI.y, A4_300_DPI.w, A4_300_DPI.h)
	const shapesInsideA4 = await shapeIdsInBounds(editor, a4RefBox)

	if (shapesInsideA4.length === 0) {
		const emptyBytes = await pdfDoc.save()
		downloadPdfBytes(emptyBytes, `lavagna-a4-${new Date().toISOString().slice(0, 10)}.pdf`)
		return
	}

	const imageResult = await editor.toImage(shapesInsideA4, {
		format: 'png',
		bounds: a4RefBox,
		background: false,
		pixelRatio: 1,
	})

	const blob = imageResult.blob
	const pngBytes = blob ? new Uint8Array(await blob.arrayBuffer()) : new Uint8Array()
	const pngImage = await pdfDoc.embedPng(pngBytes)

	const fitted = fitInsideA4(a4RefBox.w, a4RefBox.h)
	page.drawImage(pngImage, fitted)

	const outBytes = await pdfDoc.save()
	downloadPdfBytes(outBytes, `lavagna-a4-${new Date().toISOString().slice(0, 10)}.pdf`)
}
