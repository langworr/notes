import { Editor, TLGeoShape, TLShapeId, TLShapePartial, renderPlaintextFromRichText } from 'tldraw'

const MIN_W = 120
const MIN_H = 60
const PAD_X = 24
const PAD_Y = 16
const MAX_TEXT_W = 320

const FONT_FAMILIES: Record<string, string> = {
        draw: "'tldraw_draw', sans-serif",
        sans: "'tldraw_sans', sans-serif",
        serif: "'tldraw_serif', serif",
        mono: "'tldraw_mono', monospace",
}
const FONT_SIZES: Record<string, number> = { s: 18, m: 22, l: 26, xl: 32 }

export function fitGeoShapesToText(editor: Editor, ids: TLShapeId[]) {
        const updates: TLShapePartial[] = []

        for (const id of ids) {
                const shape = editor.getShape(id)
                if (!shape || shape.type !== 'geo') continue
                const geo = shape as TLGeoShape

                const text = renderPlaintextFromRichText(editor, geo.props.richText).trim()

                let textW = 0
                let textH = 0
                if (text) {
                        const m = editor.textMeasure.measureText(text, {
                                fontStyle: 'normal',
                                fontWeight: 'normal',
                                fontFamily: FONT_FAMILIES[geo.props.font] ?? FONT_FAMILIES.draw,
                                fontSize: FONT_SIZES[geo.props.size] ?? FONT_SIZES.m,
                                lineHeight: 1.35,
                                maxWidth: MAX_TEXT_W,
                                minWidth: null,
                                padding: '0px',
                        })
                        textW = m.w
                        textH = m.h
                }

                const factor = geo.props.geo === 'diamond' ? 1.6 : geo.props.geo === 'ellipse' ? 1.3 : 1

                const w = Math.max(MIN_W, Math.ceil((textW + PAD_X * 2) * factor))
                const h = Math.max(MIN_H, Math.ceil((textH + PAD_Y * 2) * factor))

                updates.push({
                        id,
                        type: 'geo',
                        x: geo.x - (w - geo.props.w) / 2,
                        y: geo.y - (h - geo.props.h) / 2,
                        props: { w, h },
                })
        }

        if (updates.length) editor.updateShapes(updates)
}
