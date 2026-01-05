# Product Sans Font Setup Instructions

## Note: Product Sans is a proprietary Google font

Product Sans adalah font proprietary milik Google yang tidak dapat didistribusikan secara bebas. Namun, Anda dapat menggunakannya jika memiliki lisensi atau file fontnya.

## Option 1: Use System Font (Currently Implemented)
Aplikasi saat ini menggunakan system font yang mirip dengan Product Sans:
- iOS: San Francisco
- Android: Roboto

## Option 2: Add Product Sans Font Files (Recommended)

### Step 1: Get Product Sans Font Files
Anda perlu mendapatkan font files berikut:
- `ProductSans-Regular.ttf`
- `ProductSans-Medium.ttf`
- `ProductSans-Bold.ttf`

### Step 2: Add to Project
Copy font files ke folder ini:
```
committee-app/assets/fonts/
├── ProductSans-Regular.ttf
├── ProductSans-Medium.ttf
└── ProductSans-Bold.ttf
```

### Step 3: Load Fonts in App.js
File App.js sudah disiapkan untuk load fonts (lihat code di bawah).

### Step 4: Use in Components
Font akan otomatis digunakan melalui theme system kami.

## Option 3: Use Similar Free Fonts

### Alternative 1: Inter
```bash
npx expo install @expo-google-fonts/inter
```

### Alternative 2: Poppins
```bash
npx expo install @expo-google-fonts/poppins
```

### Alternative 3: Download from Google Fonts
- Visit: https://fonts.google.com/
- Search: "Roboto" atau "Open Sans" (mirip Product Sans)
- Download dan ikuti Step 2-4 di atas

## Current Status
✅ Theme configured untuk Product Sans
✅ Fallback ke system font
⏳ Waiting for font files (jika tersedia)

## Example App.js Implementation

```jsx
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';

export default function App() {
  const [fontsLoaded] = useFonts({
    'ProductSans-Regular': require('./assets/fonts/ProductSans-Regular.ttf'),
    'ProductSans-Medium': require('./assets/fonts/ProductSans-Medium.ttf'),
    'ProductSans-Bold': require('./assets/fonts/ProductSans-Bold.ttf'),
  });

  if (!fontsLoaded) {
    return null; // or splash screen
  }

  return <AppContent />;
}
```
