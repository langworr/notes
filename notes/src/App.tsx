import {
	DefaultFillStyle,
	DefaultToolbar,
	DefaultToolbarContent,
	Tldraw,
	type TLComponents,
	type TLUiOverrides,
} from 'tldraw'
import 'tldraw/tldraw.css'
import { CustomMainMenu } from './CustomMainMenu'
import {
	MATH_ICON,
	mathOverrides,
	mathShapeUtils,
	mathTools,
	MathToolbarButton,
} from './MathInputTool'
import {
	penOverlayUtils,
	penOverrides,
	penShapeUtils,
	PenToolbarButton,
	penTools,
} from './PenTool'

const shapeUtils = [...penShapeUtils, ...mathShapeUtils]
const tools = [...penTools, ...mathTools]
const overlayUtils = [...penOverlayUtils]

const overrides: TLUiOverrides = {
	tools(editor, currentTools) {
		let next = currentTools
		if (penOverrides.tools) next = penOverrides.tools(editor, next)
		if (mathOverrides.tools) next = mathOverrides.tools(editor, next)
		return next
	},
}

const components: TLComponents = {
	MainMenu: CustomMainMenu,
	Toolbar: function Toolbar(props) {
		return (
			<DefaultToolbar {...props}>
				<PenToolbarButton />
				<MathToolbarButton />
				<DefaultToolbarContent />
			</DefaultToolbar>
		)
	},
}

const assetUrls = {
	icons: {
		'tool-math': MATH_ICON,
	},
}

export default function App() {
	return (
		<div style={{ position: 'fixed', inset: 0 }}>
			<Tldraw
				shapeUtils={shapeUtils}
				tools={tools}
				overlayUtils={overlayUtils}
				overrides={overrides}
				components={components}
				assetUrls={assetUrls}
				onMount={(editor) => {
					editor.setStyleForNextShapes(DefaultFillStyle, 'solid')
				}}
			/>
		</div>
	)
}
