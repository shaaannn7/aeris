"use client";

import React from "react";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading air quality overview">
      <h1 className="sr-only">Today&apos;s Air Quality</h1>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-4 w-32 rounded-full skeleton-block" />
          <div className="h-8 w-64 rounded-2xl skeleton-block" />
        </div>
        <div className="h-10 w-48 rounded-full skeleton-block" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 atmosphere-card rounded-3xl p-7 space-y-6">
          <div className="flex justify-between">
            <div className="h-4 w-36 rounded-full skeleton-block" />
            <div className="h-6 w-28 rounded-full skeleton-block" />
          </div>
          <div className="flex justify-between items-center gap-6">
            <div className="space-y-3 flex-1">
              <div className="h-16 w-40 rounded-2xl skeleton-block" />
              <div className="h-4 w-3/4 rounded-full skeleton-block" />
            </div>
            <div className="w-36 h-36 rounded-full skeleton-block shrink-0" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 rounded-2xl skeleton-block" />
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 atmosphere-card rounded-3xl p-7 space-y-4">
          <div className="h-8 w-44 rounded-2xl skeleton-block" />
          <div className="h-24 w-full rounded-2xl skeleton-block" />
          <div className="h-24 w-full rounded-2xl skeleton-block" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 atmosphere-card rounded-3xl h-72 skeleton-block" />
        <div className="lg:col-span-4 atmosphere-card rounded-3xl h-72 skeleton-block" />
      </div>
    </div>
  );
}
