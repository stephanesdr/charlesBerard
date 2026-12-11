"use client";

import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";

export type LightboxSlide = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  srcSet?: { src: string; width: number; height: number }[];
};

type LightboxDialogProps = {
  open: boolean;
  index: number;
  slides: LightboxSlide[];
  onClose: () => void;
};

export default function LightboxDialog({
  open,
  index,
  slides,
  onClose,
}: LightboxDialogProps) {
  return <Lightbox open={open} close={onClose} index={index} slides={slides} />;
}
