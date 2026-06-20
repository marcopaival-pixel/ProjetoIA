"use client";

import { useState, useRef } from "react";
import { CameraFeed } from "@/components/camera/camera-feed";
import { CheckCircle, AlertCircle, X, Mic, MicOff, Loader } from "lucide-react";
import { toast } from "sonner";

interface EnrollmentWizardProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EnrollmentWizard({ isOpen, onClose }: EnrollmentWizardProps) {
  const [step, setStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const handleFaceDetected = (descriptor: Float32Array) => {
    if (step === 2 && !isProcessing) {
      setIsProcessing(true);
      // Simulate saving descriptor to DB
      setTimeout(() => {
        setIsProcessing(false);
        setStep(3); // Next step: Voice Enrollment
      }, 1500);
    }
  };

  const reset = () => {
    setStep(1);
    setSuccess(false);
    setIsProcessing(false);
    setIsRecordingVoice(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="relative bg-gray-900 border border-gray-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden text-white">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold">Configuração Biométrica</h2>
          <button onClick={handleClose} className="p-2 hover:bg-gray-800 rounded-full text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 min-h-[300px] flex flex-col items-center justify-center">
          {step === 1 && (
            <div className="text-center space-y-6">
              <div className="mx-auto w-16 h-16 bg-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400 mb-4">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium">Consentimento e Privacidade</h3>
              <p className="text-sm text-gray-400 max-w-sm mx-auto">
                Para ativar a Presença Inteligente, precisamos capturar uma imagem do seu rosto e gravar uma pequena amostra da sua voz (Voice Print).
                Esses dados são transformados em vetores matemáticos irreversíveis e armazenados de forma segura.
              </p>
              <div className="flex gap-4 justify-center mt-6">
                <button 
                  onClick={handleClose}
                  className="px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => setStep(2)} 
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 transition-colors"
                >
                  Concordar e Continuar
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="w-full space-y-4 flex flex-col items-center">
              <h3 className="text-lg font-medium">Posicione seu rosto</h3>
              <p className="text-sm text-gray-400 text-center">Olhe diretamente para a câmera. O reconhecimento é automático.</p>
              
              <div className="relative w-full max-w-[320px] aspect-video rounded-lg overflow-hidden border-2 border-dashed border-gray-700">
                <CameraFeed 
                  isActive={true} 
                  onFaceDescriptorDetected={handleFaceDetected} 
                />
                {isProcessing && (
                  <div className="absolute inset-0 bg-gray-900/80 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
                  </div>
                )}
              </div>
              <button 
                onClick={() => setStep(3)}
                className="mt-4 px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors underline decoration-dashed"
              >
                Pular etapa de rosto (Ir para Voz)
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="w-full space-y-4 flex flex-col items-center">
              <h3 className="text-lg font-medium">Biometria de Voz</h3>
              <p className="text-sm text-gray-400 text-center max-w-xs">
                Esta gravação identifica <strong>você</strong> (quem fala), não a voz com que a IA responde.
                Leia a frase abaixo em voz alta para cadastrarmos a sua assinatura vocal.
              </p>
              
              <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 w-full text-center">
                <p className="text-indigo-300 font-medium italic">
                  "Eu sou o administrador, e esta é a minha assinatura de voz para a Athena."
                </p>
              </div>

              <div className="mt-4">
                <button
                  onClick={async () => {
                    if (isRecordingVoice) {
                      mediaRecorderRef.current?.stop();
                      setIsRecordingVoice(false);
                      setIsProcessing(true);
                    } else {
                      try {
                        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                        const mediaRecorder = new MediaRecorder(stream);
                        mediaRecorderRef.current = mediaRecorder;
                        chunksRef.current = [];

                        mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
                        mediaRecorder.onstop = async () => {
                          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                          const formData = new FormData();
                          formData.append("audio", blob);

                          try {
                            const res = await fetch("/api/voice/enroll", {
                              method: "POST",
                              body: formData
                            });
                            if (!res.ok) throw new Error();
                            
                            setSuccess(true);
                            setStep(4);
                          } catch (err) {
                            toast.error("Erro ao salvar biometria de voz.");
                          } finally {
                            setIsProcessing(false);
                            stream.getTracks().forEach(t => t.stop());
                          }
                        };

                        mediaRecorder.start();
                        setIsRecordingVoice(true);
                      } catch (err) {
                        toast.error("Erro ao acessar microfone.");
                      }
                    }
                  }}
                  disabled={isProcessing}
                  className={`flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all ${
                    isRecordingVoice 
                      ? "bg-red-500 hover:bg-red-600 text-white animate-pulse"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white"
                  }`}
                >
                  {isProcessing ? <Loader className="w-5 h-5 animate-spin" /> : isRecordingVoice ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  {isProcessing ? "Processando..." : isRecordingVoice ? "Parar Gravação" : "Iniciar Gravação"}
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="text-center space-y-6">
              <div className="mx-auto w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center text-green-400 mb-4">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium">Biometria Cadastrada!</h3>
              <p className="text-sm text-gray-400">
                A Athena agora reconhecerá o seu rosto e a sua voz automaticamente.
              </p>
              <button 
                onClick={handleClose} 
                className="w-full mt-6 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 transition-colors"
              >
                Concluir
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
