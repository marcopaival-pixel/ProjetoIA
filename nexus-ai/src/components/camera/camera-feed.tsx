"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";
import { getFaceDescriptor } from "@/lib/biometrics/face-recognition";

interface CameraFeedProps {
  isActive: boolean;
  onFaceDescriptorDetected?: (descriptor: Float32Array) => void;
  detectionInterval?: number; // ms
}

export function CameraFeed({ 
  isActive, 
  onFaceDescriptorDetected,
  detectionInterval = 1000 
}: CameraFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isActive) {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        setStream(null);
      }
      return;
    }

    let isMounted = true;

    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
        });
        if (isMounted) {
          setStream(mediaStream);
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        } else {
          mediaStream.getTracks().forEach((track) => track.stop());
        }
      } catch (err: any) {
        console.error("Error accessing camera:", err);
        setError("Não foi possível acessar a câmera. Verifique as permissões.");
      }
    };

    startCamera();

    return () => {
      isMounted = false;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isActive]);

  useEffect(() => {
    if (!isActive || !onFaceDescriptorDetected || !stream) return;

    let intervalId: NodeJS.Timeout;

    const detectLoop = async () => {
      if (videoRef.current && videoRef.current.readyState === 4) {
        try {
          const descriptor = await getFaceDescriptor(videoRef.current);
          if (descriptor) {
            onFaceDescriptorDetected(descriptor);
          }
        } catch (error) {
          // Silent catch to prevent spamming errors if models aren't loaded yet
        }
      }
    };

    intervalId = setInterval(detectLoop, detectionInterval);

    return () => clearInterval(intervalId);
  }, [isActive, stream, onFaceDescriptorDetected, detectionInterval]);

  if (!isActive) return null;

  return (
    <div className="relative overflow-hidden rounded-lg bg-gray-900 border border-gray-800 shadow-md flex items-center justify-center">
      {error ? (
        <div className="p-4 text-sm text-red-400 flex flex-col items-center gap-2 text-center">
          <CameraOff className="w-6 h-6" />
          <span>{error}</span>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover transform -scale-x-100"
          style={{ maxHeight: "240px", maxWidth: "320px" }}
        />
      )}
    </div>
  );
}
