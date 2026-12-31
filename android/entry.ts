import { App } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { androidBack, connectSystemBars, prepareAndroid, type AndroidBars } from '../src/app/android';
import { mountApp } from '../src/mount';
import { readPreference } from '../src/lib/preferences';
import '../src/styles.css';
import './android.css';

const root = document.getElementById('root')!;
const saved = readPreference('theme');
document.documentElement.dataset.treeholeTheme =
    saved === 'dark' || saved === 'light'
        ? saved
        : matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
if (prepareAndroid(root)) mountApp(root);

if (Capacitor.isNativePlatform()) {
    connectSystemBars(registerPlugin<AndroidBars>('QiushuiBars'));
    void App.addListener('backButton', () => {
        if (!androidBack()) void App.minimizeApp();
    });
}
