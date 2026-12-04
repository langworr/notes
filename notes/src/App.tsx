import { Tldraw, TLComponents } from 'tldraw'
import 'tldraw/tldraw.css'
import { CustomMainMenu } from './CustomMainMenu'

const components: TLComponents = {
        MainMenu: CustomMainMenu,
}

export default function App() {
        return (
                <div style={{ position: 'fixed', inset: 0 }}>
                        <Tldraw components={components} />
                </div>
        )
}
