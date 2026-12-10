import ExpoModulesCore
import AVFoundation
import UIKit
import CoreGraphics
import ImageIO

private enum MediaAnalysisError: Error { case invalidFile, invalidSize, noSamples, imageDecode }
public class TNDevMediaModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TNDevMedia")
    AsyncFunction("waveformAsync") { (uri: String, bins: Int) throws -> [Float] in
      guard let url = URL(string: uri), url.isFileURL, (1...1024).contains(bins) else { throw MediaAnalysisError.invalidFile }
      let file = try AVAudioFile(forReading: url, commonFormat: .pcmFormatFloat32, interleaved: false)
      let length = file.length
      guard length > 0, let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: 8192) else { throw MediaAnalysisError.noSamples }
      var peaks = Array(repeating: Float(0), count: bins)
      var offset: AVAudioFramePosition = 0
      while offset < length {
        try file.read(into: buffer, frameCount: AVAudioFrameCount(min(8192, length - offset)))
        guard buffer.frameLength > 0, let samples = buffer.floatChannelData else { break }
        for frame in 0..<Int(buffer.frameLength) {
          let bin = min(bins - 1, Int((offset + Int64(frame)) * Int64(bins) / length))
          for channel in 0..<Int(buffer.format.channelCount) {
            let sample = abs(samples[channel][frame])
            if sample.isFinite { peaks[bin] = max(peaks[bin], min(1, sample)) }
          }
        }
        offset += Int64(buffer.frameLength)
      }
      guard offset > 0 else { throw MediaAnalysisError.noSamples }
      return peaks
    }
    AsyncFunction("imageColorsAsync") { (uri: String, columns: Int, rows: Int) throws -> [String] in
      guard let url = URL(string: uri), url.isFileURL, (1...32).contains(columns), (1...32).contains(rows) else { throw MediaAnalysisError.invalidFile }
      guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
            let image = CGImageSourceCreateThumbnailAtIndex(source, 0, [kCGImageSourceCreateThumbnailFromImageAlways:true, kCGImageSourceCreateThumbnailWithTransform:true, kCGImageSourceThumbnailMaxPixelSize:1024] as CFDictionary) else { throw MediaAnalysisError.imageDecode }
      // Match the original media block's aspect-fill crop, downsample to the
      // same source grid as the particle geometry, and return top-down RGB.
      let targetAspect = 1.45
      let width = Double(image.width), height = Double(image.height)
      let cropWidth = min(width, height * targetAspect), cropHeight = min(height, width / targetAspect)
      guard let cropped = image.cropping(to: CGRect(x:(width-cropWidth)/2,y:(height-cropHeight)/2,width:cropWidth,height:cropHeight)) else { throw MediaAnalysisError.imageDecode }
      var pixels = [UInt8](repeating: 0, count: columns * rows * 4)
      let success = pixels.withUnsafeMutableBytes { buffer -> Bool in
        guard let context = CGContext(data:buffer.baseAddress,width:columns,height:rows,bitsPerComponent:8,bytesPerRow:columns*4,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue) else { return false }
        context.interpolationQuality = .medium
        context.draw(cropped,in:CGRect(x:0,y:0,width:columns,height:rows))
        return true
      }
      guard success else { throw MediaAnalysisError.imageDecode }
      return stride(from:0,to:pixels.count,by:4).map { i in String(format:"#%02x%02x%02x",Int(pixels[i]),Int(pixels[i+1]),Int(pixels[i+2])) }
    }
  }
}
