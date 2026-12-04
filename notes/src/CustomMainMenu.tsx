import {
        DefaultMainMenu,
        DefaultMainMenuContent,
        TldrawUiMenuGroup,
        TldrawUiMenuItem,
        TldrawUiMenuSubmenu,
        useDialogs,
} from 'tldraw'
import { MermaidDialog } from './MermaidDialog'

export function CustomMainMenu() {
        const { addDialog } = useDialogs()

        return (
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
                                        </TldrawUiMenuGroup>
                                </TldrawUiMenuSubmenu>
                        </TldrawUiMenuGroup>
                </DefaultMainMenu>
        )
}
