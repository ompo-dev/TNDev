package expo.modules.tndevvaultkey

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import kotlin.math.roundToInt
import java.util.Locale

class TNDevMediaModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TNDevMedia")
    AsyncFunction("waveformAsync") { uri: String, bins: Int ->
      require(bins in 32..1024)
      MixWaveform.read(uri, bins)
    }
    AsyncFunction("imageColorsAsync") { uri: String, columns: Int, rows: Int ->
      require(columns in 1..32 && rows in 1..32)
      val url = Uri.parse(uri)
      require(url.scheme == "file")
      val file = File(requireNotNull(url.path))
      require(file.isFile)
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeFile(file.absolutePath, bounds)
      require(bounds.outWidth > 0 && bounds.outHeight > 0)
      var sample = 1
      while (maxOf(bounds.outWidth, bounds.outHeight) / sample > 1024) sample *= 2
      val source = requireNotNull(BitmapFactory.decodeFile(file.absolutePath, BitmapFactory.Options().apply { inSampleSize = sample }))
      try {
        val w = minOf(source.width, (source.height * 1.45).roundToInt()).coerceAtLeast(1)
        val h = minOf(source.height, (source.width / 1.45).roundToInt()).coerceAtLeast(1)
        val crop = Bitmap.createBitmap(source,(source.width-w)/2,(source.height-h)/2,w,h)
        try {
          val grid = Bitmap.createScaledBitmap(crop, columns, rows, true)
          try { List(columns * rows) { i ->
            val c = grid.getPixel(i % columns, i / columns)
            String.format(Locale.ROOT,"#%02x%02x%02x",Color.red(c),Color.green(c),Color.blue(c))
          } } finally { if (grid !== crop) grid.recycle() }
        } finally { if (crop !== source) crop.recycle() }
      } finally { source.recycle() }
    }
  }
}
