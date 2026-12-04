import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, SafeAreaView, Dimensions
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { WebView } from "react-native-webview";
import Svg, { Path, Circle, Line, Rect } from "react-native-svg";

const W = Dimensions.get("window").width;
const weatherText = code => {
  if (code === 0) return "Cerah";
  if ([1, 2].includes(code)) return "Cerah berawan";
  if (code === 3) return "Berawan";
  if ([45, 48].includes(code)) return "Berkabut";
  if ([51, 53, 55, 56, 57].includes(code)) return "Gerimis";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Hujan";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Salju";
  if ([95, 96, 99].includes(code)) return "Badai petir";
  return "Tidak diketahui";
};
const weatherIcon = code => {
  if (code === 0) return "☀️";
  if ([1,2].includes(code)) return "🌤️";
  if (code === 3) return "☁️";
  if ([45,48].includes(code)) return "🌫️";
  if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return "🌧️";
  if ([95,96,99].includes(code)) return "⛈️";
  return "🌥️";
};
const num = v => Number.isFinite(Number(v)) ? Math.round(Number(v)) : "--";

function Panel({ title, children, style }) {
  return <View style={[s.panel, style]}><Text style={s.panelTitle}>{title}</Text>{children}</View>;
}

function TempChart({ values }) {
  const data = (values || []).slice(0, 12).map(Number).filter(Number.isFinite);
  if (data.length < 2) return <Text style={s.muted}>Grafik belum tersedia.</Text>;
  const width = W - 76, height = 125, min = Math.min(...data)-2, max = Math.max(...data)+2;
  const pts = data.map((v,i) => `${18+i*(width-36)/(data.length-1)},${height-18-((v-min)/(max-min||1))*(height-36)}`);
  return <View>
    <Svg width={width} height={height}>
      {[0,1,2].map(i=><Line key={i} x1="18" x2={width-18} y1={20+i*40} y2={20+i*40} stroke="#263b55" strokeDasharray="4 5"/>)}
      <Path d={"M "+pts.join(" L ")} fill="none" stroke="#45d9df" strokeWidth="3" strokeLinecap="round"/>
      {pts.map((p,i)=>{const [x,y]=p.split(",");return <Circle key={i} cx={x} cy={y} r="3.5" fill="#7ef3ed"/>})}
    </Svg>
    <View style={s.chartLabels}><Text style={s.muted}>Sekarang</Text><Text style={s.muted}>+6 jam</Text><Text style={s.muted}>+12 jam</Text></View>
  </View>;
}

export default function App() {
  const [query,setQuery]=useState("Jakarta");
  const [city,setCity]=useState(null);
  const [weather,setWeather]=useState(null);
  const [air,setAir]=useState(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");

  async function searchCity(name=query) {
    if (!name.trim()) return;
    setLoading(true); setError("");
    try {
      const g=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=id&format=json`);
      const gj=await g.json();
      if (!gj.results?.length) throw new Error("Kota tidak ditemukan. Periksa nama kota.");
      const c=gj.results[0]; setCity(c);
      const params="current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=5&timezone=auto";
      const [wr,ar]=await Promise.all([
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}&${params}`),
        fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${c.latitude}&longitude=${c.longitude}&current=us_aqi,european_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,ozone,sulphur_dioxide&timezone=auto`)
      ]);
      const [wj,aj]=await Promise.all([wr.json(),ar.json()]);
      if (!wj.current) throw new Error("Data cuaca tidak berhasil dimuat.");
      setWeather(wj); setAir(aj.current || null);
    } catch(e) { setError(e.message || "Terjadi kesalahan koneksi."); }
    finally { setLoading(false); }
  }
  useEffect(()=>{searchCity("Jakarta");},[]);
  const cur=weather?.current, daily=weather?.daily, hourly=weather?.hourly;
  const aqi=air?.us_aqi;
  const aqiLabel=aqi==null?"Tidak tersedia":aqi<=50?"Baik":aqi<=100?"Sedang":aqi<=150?"Tidak sehat untuk kelompok sensitif":aqi<=200?"Tidak sehat":"Sangat tidak sehat";

  const mapHtml = city ? `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#map{height:100%;margin:0;background:#102338}</style></head><body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>var map=L.map('map',{zoomControl:false}).setView([${city.latitude},${city.longitude}],7);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);L.circleMarker([${city.latitude},${city.longitude}],{radius:9,color:'#40e0df',fillColor:'#40e0df',fillOpacity:1}).addTo(map).bindPopup('${city.name}').openPopup();</script></body></html>` : "";

  return <LinearGradient colors={["#071629","#101b38","#171638"]} style={{flex:1}}>
    <SafeAreaView style={{flex:1}}>
      <ScrollView contentContainerStyle={s.container}>
        <View style={s.header}><Text style={s.logo}>◉</Text><View><Text style={s.brand}>Weather & Air Quality</Text><Text style={s.sub}>Informasi cuaca dan kualitas udara</Text></View></View>
        <Panel title="PENCARIAN LOKASI">
          <View style={s.searchRow}>
            <TextInput value={query} onChangeText={setQuery} onSubmitEditing={()=>searchCity()} placeholder="Masukkan nama kota..." placeholderTextColor="#8193aa" style={s.input}/>
            <TouchableOpacity style={s.searchBtn} onPress={()=>searchCity()}><Text style={s.searchText}>Cari</Text></TouchableOpacity>
          </View>
          <View style={s.quickRow}>{["Jakarta","Bandung","Medan","Surabaya"].map(x=><TouchableOpacity key={x} onPress={()=>{setQuery(x);searchCity(x)}} style={s.chip}><Text style={s.chipText}>{x}</Text></TouchableOpacity>)}</View>
          {loading && <ActivityIndicator color="#50e2df" style={{marginTop:12}}/>}
          {!!error && <Text style={s.error}>{error}</Text>}
        </Panel>

        {cur && <Panel title="CUACA SAAT INI">
          <View style={s.cityRow}><View><Text style={s.city}>{city?.name}, {city?.country}</Text><Text style={s.muted}>Data langsung dari Open-Meteo</Text></View><Text style={s.bigIcon}>{weatherIcon(cur.weather_code)}</Text></View>
          <View style={s.tempRow}><Text style={s.temp}>{num(cur.temperature_2m)}°</Text><View><Text style={s.condition}>{weatherText(cur.weather_code)}</Text><Text style={s.muted}>Terasa seperti {num(cur.apparent_temperature)}°C</Text></View></View>
          <View style={s.stats}>
            <Stat label="Kelembapan" value={`${num(cur.relative_humidity_2m)}%`} icon="💧"/>
            <Stat label="Kecepatan angin" value={`${num(cur.wind_speed_10m)} km/j`} icon="💨"/>
            <Stat label="Curah hujan" value={`${num(cur.precipitation)} mm`} icon="🌧️"/>
          </View>
        </Panel>}

        {city && <Panel title="PETA LOKASI">
          <View style={s.map}><WebView originWhitelist={["*"]} source={{html:mapHtml}} javaScriptEnabled domStorageEnabled/></View>
          <Text style={s.mapCaption}>{city.name} • {city.latitude.toFixed(3)}, {city.longitude.toFixed(3)}</Text>
        </Panel>}

        {air && <Panel title="KUALITAS UDARA (AIR QUALITY)">
          <View style={s.aqiRow}><View><Text style={s.muted}>Indeks kualitas udara (US AQI)</Text><Text style={s.aqi}>{num(aqi)}</Text><Text style={s.condition}>{aqiLabel}</Text></View><Text style={{fontSize:34}}>🍃</Text></View>
          <View style={s.stats}>
            <Stat label="PM2.5" value={`${num(air.pm2_5)} µg/m³`} icon="◉"/>
            <Stat label="PM10" value={`${num(air.pm10)} µg/m³`} icon="◉"/>
            <Stat label="Ozon" value={`${num(air.ozone)} µg/m³`} icon="◉"/>
          </View>
        </Panel>}

        {hourly && <Panel title="GRAFIK PERUBAHAN SUHU">
          <TempChart values={hourly.temperature_2m}/>
        </Panel>}

        {daily && <Panel title="PRAKIRAAN CUACA 5 HARI">
          {daily.time.map((day,i)=><View key={day} style={s.forecast}>
            <Text style={s.forecastDay}>{i===0?"Hari ini":new Date(day+"T00:00:00").toLocaleDateString("id-ID",{weekday:"short"})}</Text>
            <Text style={s.forecastIcon}>{weatherIcon(daily.weather_code[i])}</Text>
            <Text style={s.muted}>{weatherText(daily.weather_code[i])}</Text>
            <Text style={s.forecastTemp}>{num(daily.temperature_2m_max[i])}° / {num(daily.temperature_2m_min[i])}°</Text>
          </View>)}
        </Panel>}
        <Text style={s.footer}>Sumber data: Open-Meteo • Peta: OpenStreetMap{"\n"}Aplikasi UTS Praktik RPL • React Native Expo</Text>
      </ScrollView>
    </SafeAreaView>
  </LinearGradient>;
}
function Stat({label,value,icon}) {
  return <View style={s.stat}><Text style={s.statIcon}>{icon}</Text><Text style={s.statValue}>{value}</Text><Text style={s.muted}>{label}</Text></View>;
}
const s=StyleSheet.create({
 container:{padding:16,paddingBottom:32},header:{flexDirection:"row",alignItems:"center",marginBottom:18,gap:10},
 logo:{color:"#53e5e1",fontSize:30},brand:{color:"#f4f8ff",fontSize:20,fontWeight:"800"},sub:{color:"#8fa5bd",fontSize:11,marginTop:2},
 panel:{backgroundColor:"rgba(12,31,54,0.94)",borderColor:"#24425f",borderWidth:1,borderRadius:16,padding:15,marginBottom:13},
 panelTitle:{color:"#62dfe1",fontSize:11,fontWeight:"800",letterSpacing:1.2,marginBottom:13},
 searchRow:{flexDirection:"row",gap:8},input:{flex:1,backgroundColor:"#071a30",borderWidth:1,borderColor:"#294966",borderRadius:10,paddingHorizontal:12,color:"white",height:44},
 searchBtn:{backgroundColor:"#28cbd0",borderRadius:10,justifyContent:"center",paddingHorizontal:18},searchText:{color:"#062033",fontWeight:"800"},
 quickRow:{flexDirection:"row",gap:7,marginTop:11,flexWrap:"wrap"},chip:{backgroundColor:"#183b58",paddingVertical:7,paddingHorizontal:11,borderRadius:20},chipText:{color:"#c5e7f1",fontSize:12},
 error:{color:"#ff9c9c",marginTop:10},cityRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},city:{color:"white",fontSize:18,fontWeight:"700"},muted:{color:"#91a6bc",fontSize:11},
 bigIcon:{fontSize:36},tempRow:{flexDirection:"row",alignItems:"center",gap:14,marginVertical:10},temp:{fontSize:58,color:"white",fontWeight:"300"},condition:{color:"#e5f2fa",fontSize:15,fontWeight:"700"},
 stats:{flexDirection:"row",justifyContent:"space-between",gap:7,marginTop:10},stat:{flex:1,backgroundColor:"#102b47",borderRadius:11,padding:10,alignItems:"center",minHeight:83,justifyContent:"center"},
 statIcon:{fontSize:18,marginBottom:5},statValue:{color:"white",fontWeight:"800",fontSize:14,marginBottom:4},
 map:{height:210,borderRadius:12,overflow:"hidden"},mapCaption:{color:"#9bb0c5",fontSize:10,marginTop:8},
 aqiRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},aqi:{fontSize:42,color:"#66e2c1",fontWeight:"800",marginVertical:2},
 chartLabels:{flexDirection:"row",justifyContent:"space-between",marginHorizontal:8},forecast:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingVertical:10,borderBottomWidth:1,borderBottomColor:"#203c57"},
 forecastDay:{color:"#e4eff8",width:62,fontWeight:"700"},forecastIcon:{fontSize:21},forecastTemp:{color:"white",fontWeight:"700"},footer:{textAlign:"center",color:"#6f879f",fontSize:10,lineHeight:17,marginTop:4}
});
