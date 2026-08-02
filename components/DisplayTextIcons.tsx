import { cn, getTechLogos } from "@/utils";
import Image from "next/image";
import React from "react";

interface TechIconProps {
  techstack: string[];
}

const DisplayTextIcons = ({ techstack }: TechIconProps) => {
  const techIcons = getTechLogos(techstack);
  return (
    <div className="flex flex-row gap-1">
      {techIcons.slice(0, 3).map(({ tech, url }, index) => (
        <div key={tech}
          className={cn("relative group rounded-full p-1.5 flex items-center justify-center", index >= 1 ? "-ml-3" : "")}
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
          <span className="tech-tooltip">{tech}</span>
          <Image src={url} alt={tech} width={18} height={18} className="size-[18px] object-contain" priority />
        </div>
      ))}
    </div>
  );
};

export default DisplayTextIcons;
