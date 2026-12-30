import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { androidBack, prepareAndroid } from '../src/app/android';
import { mountApp } from '../src/mount';
import '../src/styles.css';

const root = document.getElementById('root')!;
if (prepareAndroid(root)) mountApp(root);

if (Capacitor.isNativePlatform()) {
    void App.addListener('backButton', () => {
        if (!androidBack()) void App.minimizeApp();
    });
}
