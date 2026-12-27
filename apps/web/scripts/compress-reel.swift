// Shrinks a reel for the site: 720 x 1280 H.264 at 1.3 Mbps with AAC sound, ready to stream.
// Mac only: swift scripts/compress-reel.swift <in.mp4> <out.mp4>
import AVFoundation

let paths = CommandLine.arguments.dropFirst().map { URL(fileURLWithPath: $0) }
guard paths.count == 2 else { fatalError("usage: compress-reel.swift <in.mp4> <out.mp4>") }
let (source, target) = (paths[0], paths[1])

let asset = AVURLAsset(url: source)
let video = try await asset.loadTracks(withMediaType: .video)[0]
let audio = try await asset.loadTracks(withMediaType: .audio).first

let reader = try AVAssetReader(asset: asset)
let writer = try AVAssetWriter(outputURL: target, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true

var pipes: [(AVAssetReaderTrackOutput, AVAssetWriterInput)] = []

func connect(_ track: AVAssetTrack, decode: [String: Any], encode: [String: Any]) {
    let output = AVAssetReaderTrackOutput(track: track, outputSettings: decode)
    let input = AVAssetWriterInput(mediaType: track.mediaType, outputSettings: encode)
    reader.add(output)
    writer.add(input)
    pipes.append((output, input))
}

connect(
    video,
    decode: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange],
    encode: [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: 720,
        AVVideoHeightKey: 1280,
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: 1_300_000,
            AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        ],
    ])
if let audio {
    connect(
        audio,
        decode: [AVFormatIDKey: kAudioFormatLinearPCM],
        encode: [
            AVFormatIDKey: kAudioFormatMPEG4AAC, AVNumberOfChannelsKey: 2,
            AVSampleRateKey: 44_100, AVEncoderBitRateKey: 96_000,
        ])
}

guard reader.startReading(), writer.startWriting() else { fatalError("could not start") }
writer.startSession(atSourceTime: .zero)

await withTaskGroup(of: Void.self) { group in
    for (index, pipe) in pipes.enumerated() {
        nonisolated(unsafe) let (output, input) = pipe
        group.addTask {
            await withCheckedContinuation { done in
                input.requestMediaDataWhenReady(on: DispatchQueue(label: "pipe\(index)")) {
                    while input.isReadyForMoreMediaData {
                        guard let sample = output.copyNextSampleBuffer() else {
                            input.markAsFinished()
                            done.resume()
                            return
                        }
                        input.append(sample)
                    }
                }
            }
        }
    }
}
await writer.finishWriting()
guard writer.status == .completed else { fatalError("\(String(describing: writer.error))") }
