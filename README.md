# Weather & Air Quality — React Native Expo

## Menjalankan di VS Code
1. Install Node.js LTS dan VS Code.
2. Ekstrak ZIP ini, lalu buka folder `weather_app_expo` di VS Code.
3. Buka Terminal VS Code dan jalankan:+
   ```bash
   npm install
   npx expo start
   ```
4. Scan QR code dengan aplikasi Expo Go di Android.

## Fitur
- Cari kota memakai Open-Meteo Geocoding API.
- Cuaca saat ini: suhu, terasa seperti, kelembapan, angin, dan curah hujan.
- Peta lokasi memakai OpenStreetMap.
- Kualitas udara: US AQI, PM2.5, PM10, dan ozon.
- Grafik suhu dan prakiraan 5 hari.
- Tidak memakai data cuaca dummy.

Catatan: Peta memerlukan koneksi internet. Data AQI dapat tidak tersedia untuk beberapa lokasi/waktu.
