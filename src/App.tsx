import { ErrorBoundary } from './components/ErrorBoundary';
import { AppView } from './app/AppView';
import { useAppController } from './app/useAppController';

function AppContent() {
    const controller = useAppController();
    return <AppView controller={controller} />;
}

export default function App() {
    return (
        <ErrorBoundary>
            <AppContent />
        </ErrorBoundary>
    );
}
