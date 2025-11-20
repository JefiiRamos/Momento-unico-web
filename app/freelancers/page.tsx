"use client";


import Sidebar from "@/app/sidebar/page"
import { FreelancersList } from "@/components/freelancers-list";

export default function FreelancersPage() {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <FreelancersList />
        </main>
      </div>
    </div>
  )
}
