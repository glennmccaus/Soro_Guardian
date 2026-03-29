import React from "react";
import JobTrailViewer from "@/components/jobs/JobTrailViewer";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Factory, AlertTriangle } from "lucide-react";

export default function FactoryJobsPage() {
  return (
    <div className="min-h-screen p-6 bg-[rgb(10,14,39)]">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Factory className="w-8 h-8 text-blue-500" />
            <h1 className="text-3xl font-bold">Factory Jobs</h1>
          </div>
          <p className="text-gray-400">
            All safety-relevant flows tracked with mandatory sign-offs and fail-closed behavior.
          </p>
        </div>

        <Alert className="mb-6 border-yellow-500/50">
          <AlertTriangle className="w-4 h-4" />
          <AlertTitle>Fail-Closed System</AlertTitle>
          <AlertDescription>
            Every job must complete all required stages with proper sign-offs. 
            If any stage cannot complete (missing permission, offline, error), 
            the job will be marked as INCOMPLETE/DEGRADED and visible below.
          </AlertDescription>
        </Alert>

        <JobTrailViewer limit={20} autoRefresh={true} />
      </div>
    </div>
  );
}