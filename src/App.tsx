import { ErrorBoundary } from './components/ErrorBoundary';
import { AppView } from './app/AppView';
import { useAppController } from './app/useAppController';
import { MobileLayout, useMediaQuery } from './lib/useMediaQuery';

function AppContent() {
    const controller = useAppController();
    const mobile = useMediaQuery('(max-width: 760px)');
    return (
        <MobileLayout value={mobile}>
            <AppView controller={controller} />
        </MobileLayout>
    );
}

export default function App() {
    return (
        <ErrorBoundary>
            <AppContent />
        </ErrorBoundary>
    );
}
