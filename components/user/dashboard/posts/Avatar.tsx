import { mediaUrl } from "./postHelpers";

export default function Avatar({ name, image, className }: { name: string; image?: string; className: string }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={mediaUrl(image)} alt="" className={`${className} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span aria-hidden="true" className={`${className} flex shrink-0 items-center justify-center rounded-full bg-[#EEF0FF] font-bold text-[#0000F0]`}>
      {(name.trim()[0] ?? "S").toUpperCase()}
    </span>
  );
}
