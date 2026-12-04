import { useState } from 'react'
import { fitGeoShapesToText } from './fitShapesToText'

import {
        TLUiDialogProps,
        TldrawUiButton,
        TldrawUiButtonLabel,
        TldrawUiDialogBody,
        TldrawUiDialogCloseButton,
        TldrawUiDialogFooter,
        TldrawUiDialogHeader,
        TldrawUiDialogTitle,
        useEditor,
} from 'tldraw'

const DEFAULT_CODE = `flowchart TD
  A[Start] --> B{Scelta}
  B -->|Sì| C[OK]
  B -->|No| D[Fine]`

export function MermaidDialog({ onClose }: TLUiDialogProps) {
        const editor = useEditor()
        const [code, setCode] = useState(DEFAULT_CODE)
        const [error, setError] = useState<string | null>(null)
        const [loading, setLoading] = useState(false)

        const insert = async () => {
                setError(null)
                setLoading(true)
                try {
                        const { createMermaidDiagram } = await import('@tldraw/mermaid')
                        const before = new Set(editor.getCurrentPageShapeIds())

                        await createMermaidDiagram(editor, code, {
                                mermaidConfig: {
                                        flowchart: { nodeSpacing: 80, rankSpacing: 80 },
                                },
                                async onUnsupportedDiagram(svgString) {
                                        await editor.putExternalContent({ type: 'svg-text', text: svgString })
                                },
                                blueprintRender: {
                                        position: editor.getViewportPageBounds().center,
                                        centerOnPosition: true,
                                },
                        })

                        const created = [...editor.getCurrentPageShapeIds()].filter((id) => !before.has(id))

                        fitGeoShapesToText(editor, created)

                        editor.setSelectedShapes(created)
                        editor.zoomToSelection({ animation: { duration: 200 } })
                        onClose()
                } catch (e) {
                        setError(e instanceof Error ? e.message : 'Errore nel parsing del codice Mermaid')
                } finally {
                        setLoading(false)
                }
        }

        return (
                <>
                        <TldrawUiDialogHeader>
                                <TldrawUiDialogTitle>Inserisci diagramma Mermaid</TldrawUiDialogTitle>
                                <TldrawUiDialogCloseButton />
                        </TldrawUiDialogHeader>

                        <TldrawUiDialogBody style={{ width: 480, maxWidth: '100%' }}>
                                <textarea
                                        value={code}
                                        onChange={(e) => setCode(e.target.value)}
                                        spellCheck={false}
                                        rows={14}
                                        style={{ width: '100%', fontFamily: 'monospace', fontSize: 13, resize: 'vertical' }}
                                        placeholder="Incolla qui il codice Mermaid…"
                                />
                                {error && <div style={{ color: 'var(--color-danger)', marginTop: 8 }}>{error}</div>}
                        </TldrawUiDialogBody>

                        <TldrawUiDialogFooter className="tlui-dialog__footer__actions">
                                <TldrawUiButton type="normal" onClick={onClose}>
                                        <TldrawUiButtonLabel>Annulla</TldrawUiButtonLabel>
                                </TldrawUiButton>
                                <TldrawUiButton type="primary" onClick={insert} disabled={loading || !code.trim()}>
                                        <TldrawUiButtonLabel>{loading ? 'Inserimento…' : 'Inserisci'}</TldrawUiButtonLabel>
                                </TldrawUiButton>
                        </TldrawUiDialogFooter>
                </>
        )
}
