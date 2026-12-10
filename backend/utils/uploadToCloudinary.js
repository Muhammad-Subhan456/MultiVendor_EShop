const cloudinary = require("cloudinary");

/**
 * Upload a data-URI / URL to Cloudinary.
 * In DEVELOPMENT, if Cloudinary rejects the request (e.g. bad keys → 403),
 * fall back to a placeholder so local signup/product flows still work.
 */
const uploadToCloudinary = async (file, folder = "avatars") => {
  try {
    const result = await cloudinary.v2.uploader.upload(file, { folder });
    return {
      public_id: result.public_id,
      url: result.secure_url,
      fromFallback: false,
    };
  } catch (error) {
    const isDev = process.env.NODE_ENV !== "PRODUCTION";
    if (!isDev) {
      throw error;
    }

    console.warn(
      `Cloudinary upload failed (${error.message}). Using local placeholder in DEVELOPMENT.`
    );

    // Always use a short HTTP URL (never a data: URI).
    // Activation emails put this avatar URL inside a JWT — data URIs make
    // the link enormous and email clients break it ("page not found").
    return {
      public_id: `${folder}/local-fallback-${Date.now()}`,
      url: `https://placehold.co/150x150/png?text=${encodeURIComponent(folder)}`,
      fromFallback: true,
    };

  }
};

module.exports = uploadToCloudinary;
