import { Linking } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import html from './html';

// Menangkap unduhan CSV, karena WebView tidak bisa mengunduh blob sendiri
const jembatan = `
(function () {
  var blobs = {};
  var buat = URL.createObjectURL;
  URL.createObjectURL = function (b) { var u = buat.call(URL, b); blobs[u] = b; return u; };
  var klik = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    var blob = blobs[this.href], nama = this.download;
    if (!blob || !nama) return klik.call(this);
    var r = new FileReader();
    r.onload = function () {
      window.ReactNativeWebView.postMessage(JSON.stringify({ nama: nama, isi: r.result }));
    };
    r.readAsText(blob);
  };
})();
true;
`;

async function simpanCsv(event) {
  const { nama, isi } = JSON.parse(event.nativeEvent.data);
  const file = new File(Paths.cache, nama);
  file.create({ overwrite: true });
  file.write('\uFEFF' + isi.replace(/^\uFEFF/, ''));
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv' });
}

const luar = (url) => url.startsWith('https://wa.me/');

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#14532d' }}>
        <WebView
          source={{ html, baseUrl: 'https://localhost/' }}
          originWhitelist={['*']}
          domStorageEnabled
          injectedJavaScriptBeforeContentLoaded={jembatan}
          onMessage={simpanCsv}
          onOpenWindow={(e) => Linking.openURL(e.nativeEvent.targetUrl)}
          onShouldStartLoadWithRequest={(req) => {
            if (!luar(req.url)) return true;
            Linking.openURL(req.url);
            return false;
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
