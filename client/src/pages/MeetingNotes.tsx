import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, FileText, ClipboardList } from "lucide-react";
import { IOSSpinner } from "@/components/IOSSpinner";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PitchDocuments } from "@/components/WorkflowDocuments";

interface MeetingNotesProps {
  visitId: string;
}

interface VisitData {
  visit: {
    id: string;
    accountName: string;
    barscanAnalysis: string | null;
    meetingNotes: string | null;
    actionReport: string | null;
  };
}

export default function MeetingNotes({ visitId }: MeetingNotesProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [notes, setNotes] = useState("");
  const [visitData, setVisitData] = useState<VisitData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchVisit = async () => {
      try {
        const response = await fetch(`/api/visits/${visitId}`, {
          credentials: "include",
        });
        if (response.ok) {
          const data = await response.json();
          setVisitData(data);
          if (data.visit.meetingNotes) {
            setNotes(data.visit.meetingNotes);
          }
        }
      } catch (error) {
        console.error("Failed to fetch visit:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchVisit();
  }, [visitId]);

  const generateReportMutation = useMutation({
    mutationFn: async (meetingNotes: string) => {
      const response = await apiRequest("POST", `/api/visits/${visitId}/action-report`, {
        meetingNotes,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Action Report Generated",
        description: "Your action items have been created.",
      });
      setLocation(`/action-report/${visitId}`);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate action report",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!notes.trim()) {
      toast({
        title: "Notes Required",
        description: "Please enter your meeting notes before generating the report.",
        variant: "destructive",
      });
      return;
    }
    generateReportMutation.mutate(notes);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-dvh pb-nav-safe bg-black">
        <p className="text-[#9CA3AF]">Loading...</p>
      </div>
    );
  }

  if (!visitData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh pb-nav-safe px-4 bg-black">
        <p className="text-red-500 mb-2">Visit not found</p>
        <Link href="/">
          <Button variant="outline" className="border-[#2a2a2a] text-white hover:bg-white/10">
            Back to Home
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-dvh pb-nav-safe bg-black">
      <header className="bg-black p-4 sticky-top-safe z-10 border-b border-[#1a1a1a]">
        <div className="flex items-center gap-3">
          <Link href={`/visit/${visitId}`}>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" data-testid="button-back">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white" data-testid="text-page-title">
              Meeting Mode
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              {visitData.visit.accountName}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto ios-scroll p-4 space-y-4">
        {/* Pitch Documents - Quick access to materials during meeting */}
        <PitchDocuments visitId={visitId} />
        
        <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-instructions">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-white">
              <ClipboardList className="h-5 w-5 text-[#0EA5E9]" />
              Record Your Meeting
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#9CA3AF] mb-4">
              Enter your notes from the meeting. Include what was discussed, decisions made, 
              products shown, buyer reactions, objections, and any commitments or next steps.
            </p>
            
            <div className="space-y-3 mb-4">
              <p className="font-medium text-[#F59E0B] text-sm">Key Questions to Ask:</p>
              <div className="space-y-2">
                <div className="flex items-start gap-2 bg-[#0a0a0a] p-3 rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#0EA5E9] font-medium">1.</span>
                  <span className="text-white text-sm">What are your well spirits?</span>
                </div>
                <div className="flex items-start gap-2 bg-[#0a0a0a] p-3 rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#0EA5E9] font-medium">2.</span>
                  <span className="text-white text-sm">When do you plan to change your menu?</span>
                </div>
                <div className="flex items-start gap-2 bg-[#0a0a0a] p-3 rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#0EA5E9] font-medium">3.</span>
                  <span className="text-white text-sm">How can we support you and your business?</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-2 text-xs text-[#9CA3AF]">
              <p className="font-medium text-white">Additional notes to capture:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Who did you meet with? (name, role)</li>
                <li>What products did you present?</li>
                <li>What was their reaction?</li>
                <li>Any objections or concerns?</li>
                <li>What did they commit to?</li>
                <li>Follow-up items discussed?</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl" data-testid="card-notes-input">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-white">
              <FileText className="h-4 w-4 text-[#F59E0B]" />
              Meeting Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Enter your meeting notes here...

Example:
Met with John (Bar Manager) and Sarah (Owner).

Presented our premium tequila line - they were interested in the Reposado for their margarita program. Currently using Patron but concerned about cost.

They asked about pricing on cases of 6+. Mentioned they're redoing their cocktail menu next month - great opportunity.

Objection: Worried about training staff on new products.
Solution offered: Free staff training session.

Committed to: Trial order of 2 cases if we can match competitor pricing.

Follow-up: Send pricing sheet by Friday, schedule training for week of the 15th."
              className="min-h-[300px] bg-[#0a0a0a] border-[#2a2a2a] text-white placeholder:text-[#6B7280] resize-none"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              data-testid="input-meeting-notes"
            />
            <p className="text-xs text-[#6B7280] mt-2">
              {notes.length} characters
            </p>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <Button
            className="w-full bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white"
            onClick={handleSubmit}
            disabled={generateReportMutation.isPending || !notes.trim()}
            data-testid="button-generate-report"
          >
            {generateReportMutation.isPending ? (
              <>
                <IOSSpinner size="sm" color="white" className="mr-2" />
                Generating Action Report...
              </>
            ) : (
              <>
                <ClipboardList className="h-4 w-4 mr-2" />
                Generate Action Report
              </>
            )}
          </Button>

          <Button
            variant="outline"
            className="w-full border-[#2a2a2a] text-white hover:bg-white/10"
            onClick={() => setLocation(`/visit/${visitId}`)}
            data-testid="button-back-to-summary"
          >
            Back to Sales Plan
          </Button>
        </div>
      </main>
    </div>
  );
}
