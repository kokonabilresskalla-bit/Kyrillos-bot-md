import { ffmpeg } from "../core/prototype_converter.js";

async function runConversion(buffer, args, inputExt, outputExt, minBytes = 1) {
    let converted;
    try {
        converted = await ffmpeg(buffer, args, inputExt, outputExt);
        const output = converted?.data;
        if (!Buffer.isBuffer(output) || output.length < minBytes) {
            throw new Error("الملف الناتج صغير جداً أو غير صالح");
        }
        return output;
    } finally {
        try { await converted?.delete?.(); } catch {}
    }
}

async function webp2mp4(buffer) {
    try {
        console.log("محاولة التحويل باستخدام FFmpeg...");
        const result = await runConversion(buffer, [
            "-c:v", "libx264",
            "-pix_fmt", "yuv420p",
            "-movflags", "+faststart",
            "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-crf", "23"
        ], "webp", "mp4", 1000);
        console.log("تم التحويل بنجاح عبر FFmpeg");
        return result;
    } catch (error) {
        console.error("FFmpeg error:", error);
        throw new Error("فشل تحويل الاستيكر إلى فيديو. تأكد من أن FFmpeg مثبت بشكل صحيح.");
    }
}

async function webp2png(buffer) {
    try {
        return await runConversion(buffer, [
            "-c:v", "png",
            "-pix_fmt", "rgba"
        ], "webp", "png");
    } catch (error) {
        console.error("PNG conversion error:", error);
        throw new Error("فشل تحويل الاستيكر إلى صورة");
    }
}

export { webp2mp4, webp2png };
