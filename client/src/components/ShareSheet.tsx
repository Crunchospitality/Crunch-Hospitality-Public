import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Mail,
  MessageCircle,
  Copy,
  Check,
  Share2,
  FileText,
  Smartphone,
  Download,
  Loader2,
} from "lucide-react";
import { SiWhatsapp } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";

interface ShareSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  textContent: string;
  pdfUrl?: string;
  reportUrl?: string;
}

export function ShareSheet({ 
  isOpen, 
  onClose, 
  title, 
  textContent, 
  pdfUrl,
  reportUrl 
}: ShareSheetProps) {
  const { toast } = useToast();
  const [isCopied, setIsCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const shareUrl = reportUrl || window.location.href;
  const encodedText = encodeURIComponent(textContent);
  const encodedTitle = encodeURIComponent(title);

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: title,
          text: textContent,
          url: shareUrl,
        });
        toast({
          title: "Shared",
          description: "Report shared successfully",
        });
        onClose();
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          toast({
            title: "Share Failed",
            description: "Could not share the report",
            variant: "destructive",
          });
        }
      }
    } else {
      toast({
        title: "Not Supported",
        description: "Native sharing is not available on this device",
        variant: "destructive",
      });
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(textContent);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
      toast({
        title: "Copied",
        description: "Report text copied to clipboard",
      });
    } catch {
      toast({
        title: "Copy Failed",
        description: "Please copy manually",
        variant: "destructive",
      });
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Link Copied",
        description: "Report link copied to clipboard",
      });
    } catch {
      toast({
        title: "Copy Failed",
        description: "Please copy the link manually",
        variant: "destructive",
      });
    }
  };

  const handleEmailText = () => {
    const mailtoUrl = `mailto:?subject=${encodedTitle}&body=${encodedText}`;
    window.location.href = mailtoUrl;
    onClose();
  };

  const handleEmailWithPdf = () => {
    const pdfNote = pdfUrl 
      ? `\n\n📎 PDF Report: ${window.location.origin}${pdfUrl}`
      : '';
    const bodyWithPdf = encodeURIComponent(textContent + pdfNote);
    const mailtoUrl = `mailto:?subject=${encodedTitle}&body=${bodyWithPdf}`;
    window.location.href = mailtoUrl;
    onClose();
  };

  const handleSMS = () => {
    const truncatedText = textContent.length > 500 
      ? textContent.substring(0, 500) + '...\n\nFull report: ' + shareUrl
      : textContent;
    const smsUrl = `sms:?body=${encodeURIComponent(truncatedText)}`;
    window.location.href = smsUrl;
    onClose();
  };

  const handleWhatsApp = () => {
    const whatsappText = textContent + '\n\n' + shareUrl;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;
    window.open(whatsappUrl, '_blank');
    onClose();
  };

  const handleDownloadPdf = async () => {
    if (!pdfUrl) {
      toast({
        title: "No PDF Available",
        description: "PDF is not available for this report",
        variant: "destructive",
      });
      return;
    }

    setIsDownloading(true);
    try {
      const response = await fetch(pdfUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Downloaded",
        description: "PDF downloaded successfully",
      });
    } catch (err) {
      toast({
        title: "Download Failed",
        description: "Could not download the PDF",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const supportsNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share Report
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-3 py-4">
          {supportsNativeShare && (
            <Button
              variant="default"
              className="w-full justify-start gap-3 h-12"
              onClick={handleNativeShare}
              data-testid="button-native-share"
            >
              <Smartphone className="h-5 w-5" />
              <div className="text-left">
                <div className="font-medium">Share via Device</div>
                <div className="text-xs opacity-70">Email, Messages, Apps & More</div>
              </div>
            </Button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="justify-start gap-2 h-12"
              onClick={handleEmailText}
              data-testid="button-email-text"
            >
              <Mail className="h-4 w-4" />
              <div className="text-left text-sm">
                <div>Email</div>
                <div className="text-xs opacity-70">Text only</div>
              </div>
            </Button>

            {pdfUrl && (
              <Button
                variant="outline"
                className="justify-start gap-2 h-12"
                onClick={handleEmailWithPdf}
                data-testid="button-email-pdf"
              >
                <FileText className="h-4 w-4" />
                <div className="text-left text-sm">
                  <div>Email</div>
                  <div className="text-xs opacity-70">With PDF link</div>
                </div>
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="justify-start gap-2 h-12"
              onClick={handleWhatsApp}
              data-testid="button-whatsapp"
            >
              <SiWhatsapp className="h-4 w-4 text-green-500" />
              <span>WhatsApp</span>
            </Button>

            <Button
              variant="outline"
              className="justify-start gap-2 h-12"
              onClick={handleSMS}
              data-testid="button-sms"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Text Message</span>
            </Button>
          </div>

          <div className="border-t pt-3 mt-1">
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="ghost"
                className="justify-start gap-2"
                onClick={handleCopyText}
                data-testid="button-copy-text"
              >
                {isCopied ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>{isCopied ? "Copied!" : "Copy Text"}</span>
              </Button>

              <Button
                variant="ghost"
                className="justify-start gap-2"
                onClick={handleCopyLink}
                data-testid="button-copy-link"
              >
                <Copy className="h-4 w-4" />
                <span>Copy Link</span>
              </Button>
            </div>

            {pdfUrl && (
              <Button
                variant="ghost"
                className="w-full justify-start gap-2 mt-2"
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                data-testid="button-download-pdf"
              >
                {isDownloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{isDownloading ? "Downloading..." : "Download PDF"}</span>
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
