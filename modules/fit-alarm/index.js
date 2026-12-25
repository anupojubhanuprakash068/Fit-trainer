import { requireNativeModule } from 'expo-modules-core';
// Throws on platforms/builds without the native module; services/alarm.js catches it and falls back.
export default requireNativeModule('FitAlarm');
