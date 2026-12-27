import Image from "next/image";
import { initialsOf } from "./cardVisuals";

/** Site-published material has no uploader name: show the StudSphere logo. */
export default function UploaderAvatar({ uploader }: { uploader?: string }) {
  const cls =
    "flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E6E8F5] text-[12px] font-bold leading-[normal] text-[#0B1035]";
  if (!uploader) {
    return (
      <span className={cls}>
        <Image src="/mobilelogo.png" alt="StudSphere" width={32} height={32} className="h-8 w-8 object-cover" />
      </span>
    );
  }
  return <span className={cls}>{initialsOf(uploader)}</span>;
}
