import { ChangeEvent, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
	DefaultMainMenu,
	DefaultMainMenuContent,
	TldrawUiMenuGroup,
	TldrawUiMenuItem,
	TldrawUiMenuSubmenu,
	useDialogs,
	useEditor,
} from 'tldraw'
import { MermaidDialog } from './MermaidDialog'
import { exportBoardAsPdf, importPdfToBoard } from './pdfBoard'
import { ALLOWED_EMBED_DOMAINS, insertWhitelistedEmbed } from './embedWhitelist'

export function CustomMainMenu() {
	const editor = useEditor()
	const { addDialog } = useDialogs()
	const pdfInputRef = useRef<HTMLInputElement | null>(null)
	const [isExportingPdf, setIsExportingPdf] = useState(false)

	// Stato per il dialogo di inserimento pagina Embed
	const [isEmbedOpen, setIsEmbedOpen] = useState(false)
	const [embedUrl, setEmbedUrl] = useState('')
	const [embedError, setEmbedError] = useState('')

	const handlePdfChange = async (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		if (!file) return
		await importPdfToBoard(editor, file)
		e.target.value = ''
	}

	const handleExportPdf = async () => {
		if (isExportingPdf) return
		setIsExportingPdf(true)
		try {
			await exportBoardAsPdf(editor)
		} finally {
			setIsExportingPdf(false)
		}
	}

	const handleConfirmEmbed = () => {
		const ok = insertWhitelistedEmbed(editor, embedUrl)
		if (!ok) {
			setEmbedError(
				`URL non consentito. Domini ammessi: ${ALLOWED_EMBED_DOMAINS.join(', ') || 'nessuno'}`
			)
			return
		}
		setEmbedError('')
		setEmbedUrl('')
		setIsEmbedOpen(false)
	}

	const embedModal = isEmbedOpen
		? createPortal(
				<div
					style={{
						position: 'fixed',
						inset: 0,
						zIndex: 9999,
						background: 'rgba(0, 0, 0, 0.35)',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
					onPointerDownCapture={(e) => e.stopPropagation()}
					onClick={() => setIsEmbedOpen(false)}
				>
					<div
						style={{
							width: 380,
							maxWidth: '90vw',
							background: 'var(--tl-color-panel)',
							color: 'var(--tl-color-text)',
							border: '1px solid var(--tl-color-divider)',
							borderRadius: 'var(--tl-radius-3)',
							boxShadow: 'var(--tl-shadow-3)',
							padding: 14,
							display: 'flex',
							flexDirection: 'column',
							gap: 10,
						}}
						onPointerDownCapture={(e) => e.stopPropagation()}
						onClick={(e) => e.stopPropagation()}
					>
						<strong>Incorpora pagina web</strong>
						<input
							type="url"
							autoFocus
							placeholder="https://www.youtube.com/watch?v=..."
							value={embedUrl}
							onChange={(e) => {
								setEmbedUrl(e.target.value)
								if (embedError) setEmbedError('')
							}}
							onKeyDownCapture={(e) => {
								e.stopPropagation()
								if (e.key === 'Enter') handleConfirmEmbed()
							}}
							onKeyUpCapture={(e) => e.stopPropagation()}
							onPointerDownCapture={(e) => e.stopPropagation()}
							style={{
								width: '100%',
								fontSize: 13,
								padding: 8,
								background: 'var(--tl-color-background)',
								color: 'var(--tl-color-text)',
								border: '1px solid var(--tl-color-divider)',
								borderRadius: 'var(--tl-radius-2)',
							}}
						/>
						{embedError && (
							<span style={{ color: 'var(--tl-color-danger)', fontSize: 12 }}>
								{embedError}
							</span>
						)}
						<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
							<button
								type="button"
								className="tlui-button tlui-button__normal"
								onClick={() => setIsEmbedOpen(false)}
							>
								Annulla
							</button>
							<button
								type="button"
								className="tlui-button tlui-button__primary"
								onClick={handleConfirmEmbed}
							>
								Inserisci
							</button>
						</div>
					</div>
				</div>,
				document.body
			)
		: null

	return (
		<>
			<input
				ref={pdfInputRef}
				type="file"
				accept="application/pdf"
				style={{ display: 'none' }}
				onChange={handlePdfChange}
			/>

			<DefaultMainMenu>
				<DefaultMainMenuContent />

				<TldrawUiMenuGroup id="addons-group">
					<TldrawUiMenuSubmenu id="addon" label="AddOn">
						<TldrawUiMenuGroup id="addon-items">
							<TldrawUiMenuItem
								id="mermaid"
								label="Mermaid"
								readonlyOk={false}
								onSelect={() => addDialog({ component: MermaidDialog })}
							/>
							<TldrawUiMenuItem
								id="embed-page"
								label="Embed pagina"
								readonlyOk={false}
								onSelect={() => {
									setEmbedError('')
									setIsEmbedOpen(true)
								}}
							/>
							<TldrawUiMenuItem
								id="import-pdf"
								label="Importa PDF"
								readonlyOk={false}
								onSelect={() => pdfInputRef.current?.click()}
							/>
							<TldrawUiMenuItem
								id="export-pdf"
								label={isExportingPdf ? 'Esportazione PDF...' : 'Esporta PDF'}
								readonlyOk={false}
								onSelect={handleExportPdf}
							/>
						</TldrawUiMenuGroup>
					</TldrawUiMenuSubmenu>
				</TldrawUiMenuGroup>
			</DefaultMainMenu>

			{embedModal}
		</>
	)
}
