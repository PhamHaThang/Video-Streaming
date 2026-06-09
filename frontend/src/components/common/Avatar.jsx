import { useState, useEffect } from "react";
import { getInitials, getAvatarColor } from "../../lib/utils";

/**
 * A reusable Avatar component that displays a user's profile picture
 * or a fallback with initials and a consistent background color.
 *
 * @param {Object} props
 * @param {string} props.src - The URL of the avatar image.
 * @param {string} props.name - The name of the user (used for initials and color).
 * @param {string|number} props.size - The size of the avatar (e.g., "8", "12", or custom pixel value).
 * @param {string} props.className - Additional classes for the container.
 * @param {string} props.fontSize - Optional font size for initials.
 */
const Avatar = ({ src, name, size = "8", className = "", fontSize }) => {
  // "idle" or "error"
  const [imgStatus, setImgStatus] = useState("idle");

  const initials = getInitials(name);
  const bgColor = getAvatarColor(name);

  // Reset status when src changes
  useEffect(() => {
    setImgStatus(src ? "idle" : "error");
  }, [src]);

  // Tailwind size vs custom value
  const isTailwindSize =
    typeof size === "string" &&
    !size.includes("px") &&
    !size.includes("rem") &&
    !isNaN(size) &&
    parseInt(size) <= 96;

  const sizeStyle = !isTailwindSize
    ? {
        width: typeof size === "number" ? `${size}px` : size,
        height: typeof size === "number" ? `${size}px` : size,
      }
    : {};
  const sizeClass = isTailwindSize ? `w-${size} h-${size}` : "";

  const showImage = src && imgStatus !== "error";

  return (
    <div
      className={`relative rounded-full overflow-hidden flex items-center justify-center text-white font-bold shrink-0 select-none ${sizeClass} ${className}`}
      style={{
        backgroundColor: bgColor,
        ...sizeStyle,
        fontSize: fontSize || undefined,
      }}>
      {/* Fallback initials — visible behind the image or when image fails */}
      <span className="flex items-center justify-center w-full h-full">
        {initials}
      </span>

      {/* Image — rendered directly on top of initials fallback */}
      {showImage && (
        <img
          key={src}
          src={src}
          alt={name || "Avatar"}
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover"
          onError={() => setImgStatus("error")}
        />
      )}
    </div>
  );
};

export default Avatar;
