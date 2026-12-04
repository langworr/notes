import 'katex/dist/katex.min.css'
import { TldrawUiMenuItem, useIsToolSelected, useTools, type TLUiOverrides } from 'tldraw'
import { MathShapeUtil } from './MathShapeUtil'
import { MathTool } from './MathTool'
import './keyboard-math-input.css'

export const MATH_ICON =
	'data:image/svg+xml;utf8,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><text x="15" y="21" font-family="Georgia, serif" font-style="italic" font-size="17" text-anchor="middle">&#8730;x</text></svg>'
	)

export const mathOverrides: TLUiOverrides = {
	tools(editor, tools) {
		tools.math = {
			id: 'math',
			icon: 'tool-math',
			label: 'Math',
			kbd: 'm',
			onSelect: () => editor.setCurrentTool('math'),
		}
		return tools
	},
}

export function MathToolbarButton() {
	const tools = useTools()
	const isMathSelected = useIsToolSelected(tools.math)
	return <TldrawUiMenuItem {...tools.math} isSelected={isMathSelected} />
}

export const mathShapeUtils = [MathShapeUtil]
export const mathTools = [MathTool]
