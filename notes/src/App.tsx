import {
	Box,
	DefaultFillStyle,
	DefaultToolbar,
	DefaultToolbarContent,
	Tldraw,
	type TLComponents,
	type TLUiOverrides,
} from 'tldraw'
import 'tldraw/tldraw.css'
import { A4_300_DPI, A4Background } from './A4Background'
import { CustomMainMenu } from './CustomMainMenu'
import { CustomEmbedShapeUtil, isAllowedEmbedUrl } from './embedWhitelist'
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

const shapeUtils = [...penShapeUtils, ...mathShapeUtils, CustomEmbedShapeUtil]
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
	Background: A4Background,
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
					editor.zoomToBounds(
						new Box(A4_300_DPI.x, A4_300_DPI.y, A4_300_DPI.w, A4_300_DPI.h),
						{ animation: { duration: 0 } }
					)

					const cleanup = editor.sideEffects.registerBeforeCreateHandler('shape', (shape) => {
						if (shape.type === 'embed' && 'url' in shape.props) {
							const url = String(shape.props.url ?? '')
							if (!isAllowedEmbedUrl(url)) {
								editor.toasts.addToast({
									title: 'Pagina non consentita',
									description: 'Questo dominio non è nella whitelist.',
								})
								return false
							}
						}
						return shape
					})

					return () => cleanup()
				}}
			/>
		</div>
	)
}
