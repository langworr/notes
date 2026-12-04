/* eslint-disable react-hooks/rules-of-hooks */
import katex from 'katex'
import { useEffect, useMemo, useRef } from 'react'
import { HTMLContainer, RecordProps, Rectangle2d, ShapeUtil, T, TLShape, useValue } from 'tldraw'
import { MathInput } from './MathInput'
import { translateToLatex } from './shorthand'


const MATH_SHAPE_TYPE = 'math'

declare module 'tldraw' {
	export interface TLGlobalShapePropsMap {
		[MATH_SHAPE_TYPE]: {
			w: number
			h: number
			text: string
		}
	}
}

export type IMathShape = TLShape<typeof MATH_SHAPE_TYPE>

const MIN_W = 40
const MIN_H = 36

function Rendered({ text }: { text: string }) {
	const html = useMemo(() => {
		if (!text.trim()) return ''
		return katex.renderToString(translateToLatex(text), {
			throwOnError: false,
			displayMode: true,
		})
	}, [text])
	if (!html) return null
	return <div className="math-rendered" dangerouslySetInnerHTML={{ __html: html }} />
}

export class MathShapeUtil extends ShapeUtil<IMathShape> {
	static override type = MATH_SHAPE_TYPE
	static override props: RecordProps<IMathShape> = {
		w: T.number,
		h: T.number,
		text: T.string,
	}

	getDefaultProps(): IMathShape['props'] {
		return { w: MIN_W, h: MIN_H, text: '' }
	}

	override canEdit() {
		return true
	}

	override canResize() {
		return false
	}

	override onEditEnd(shape: IMathShape) {
		if (!shape.props.text.trim()) {
			this.editor.deleteShape(shape.id)
		}
	}

	getGeometry(shape: IMathShape) {
		return new Rectangle2d({
			width: shape.props.w,
			height: shape.props.h,
			isFilled: true,
		})
	}

	component(shape: IMathShape) {
		const isEditing = useValue('isEditing', () => this.editor.getEditingShapeId() === shape.id, [
			shape.id,
		])
		const ref = useRef<HTMLDivElement>(null)

		useEffect(() => {
			const el = ref.current
			if (!el) return
			const measure = () => {
				const w = Math.max(MIN_W, Math.ceil(el.offsetWidth))
				const h = Math.max(MIN_H, Math.ceil(el.offsetHeight))
				const current = this.editor.getShape<IMathShape>(shape.id)
				if (!current) return
				if (Math.abs(w - current.props.w) > 1 || Math.abs(h - current.props.h) > 1) {
					this.editor.updateShape<IMathShape>({
						id: shape.id,
						type: MATH_SHAPE_TYPE,
						props: { w, h },
					})
				}
			}
			const observer = new ResizeObserver(measure)
			observer.observe(el)
			measure()
			return () => observer.disconnect()
		}, [shape.id])

		return (
			<HTMLContainer>
				<div
					ref={ref}
					className={`math-text ${isEditing ? 'math-text-editing' : ''}`}
					style={{ pointerEvents: isEditing ? 'all' : 'none' }}
				>
					{isEditing ? (
						<>
							{shape.props.text.trim() !== '' && (
								<div className="math-preview">
									<Rendered text={shape.props.text} />
								</div>
							)}
							<MathInput
								text={shape.props.text}
								onChange={(text) =>
									this.editor.updateShape<IMathShape>({
										id: shape.id,
										type: MATH_SHAPE_TYPE,
										props: { text },
									})
								}
								onDone={() => this.editor.setEditingShape(null)}
							/>
						</>
					) : (
						<Rendered text={shape.props.text} />
					)}
				</div>
			</HTMLContainer>
		)
	}

	getIndicatorPath(shape: IMathShape) {
		const p = new Path2D()
		p.rect(0, 0, shape.props.w, shape.props.h)
		return p
	}
}

