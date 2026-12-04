import { useEditor, useValue } from 'tldraw'

// Dimensioni A4 (210mm x 297mm) a 300 DPI in coordinate di pagina
export const A4_300_DPI = {
	x: 0,
	y: 0,
	w: 2480,
	h: 3508,
}

export function A4Background() {
	const editor = useEditor()

	const rect = useValue(
		'a4-300dpi-background',
		() => {
			const topLeft = editor.pageToScreen({ x: A4_300_DPI.x, y: A4_300_DPI.y })
			const zoom = editor.getZoomLevel()
			return {
				left: topLeft.x,
				top: topLeft.y,
				width: A4_300_DPI.w * zoom,
				height: A4_300_DPI.h * zoom,
			}
		},
		[editor]
	)

	return (
		<div
			style={{
				position: 'fixed',
				inset: 0,
				pointerEvents: 'none',
				overflow: 'hidden',
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: rect.left,
					top: rect.top,
					width: rect.width,
					height: rect.height,
					backgroundColor: '#ffffff',
					boxShadow: '0 10px 35px rgba(0, 0, 0, 0.16)',
					border: '1px solid rgba(0, 0, 0, 0.14)',
				}}
			/>
		</div>
	)
}
