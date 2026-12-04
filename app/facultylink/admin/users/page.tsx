"use client";

import React from "react";
import AdminPortalShell from "@/components/facultylink/admin/AdminPortalShell";
import { useLiveUsers, toInitials } from "@/lib/useLiveUsers";

interface ManagedUserRow {
  id: string;
  name: string;
  email: string;
  role: "student" | "faculty" | "admin";
  status: "Active" | "Deactivated";
  initials: string;
}

export default function UserManagementPage() {
  const { dbUsers, toggleUserActive } = useLiveUsers();

  const users: ManagedUserRow[] = dbUsers.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    status: u.status,
    initials: toInitials(u.name),
  }));

  const handleToggleStatus = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextStatus = target.status === "Active" ? "Deactivated" : "Active";
    void toggleUserActive(userId, nextStatus);
  };

  return (
    <AdminPortalShell activeKey="users" crumbTitle="User Management">
      <div className="space-y-6">
        {/* Top Header Block matching Figma Screenshot 2 */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
            USER MANAGEMENT
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Registered users and account roles
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage active and deactivated Student, Faculty, and Administrator accounts synced with MySQL.
          </p>
        </div>

        {/* Users Table Card matching Screenshot 2 */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50/30">
                  <th className="py-4 px-6">USER</th>
                  <th className="py-4 px-6">ROLE</th>
                  <th className="py-4 px-6">STATUS</th>
                  <th className="py-4 px-6 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((user) => {
                  const isActive = user.status === "Active";
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      {/* USER Column */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-[#52642D] text-white flex items-center justify-center font-bold text-xs shadow-2xs flex-shrink-0">
                            {user.initials}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-gray-900">
                              {user.name}
                            </div>
                            <div className="text-[11px] text-gray-400">
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* ROLE Column */}
                      <td className="py-4 px-6">
                        <span className="inline-block text-xs font-semibold px-3 py-1 rounded-md bg-blue-50 text-blue-700">
                          {user.role}
                        </span>
                      </td>

                      {/* STATUS Column */}
                      <td className="py-4 px-6">
                        <span
                          className={`text-xs font-semibold ${
                            isActive ? "text-emerald-700" : "text-gray-400"
                          }`}
                        >
                          {user.status}
                        </span>
                      </td>

                      {/* ACTION Column */}
                      <td className="py-4 px-6 text-right">
                        {user.role === "admin" ? (
                          <span className="inline-block px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-200">
                            Protected
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user.id)}
                            className={`cursor-pointer px-4 py-1.5 rounded-xl text-xs font-semibold border transition shadow-2xs ${
                              isActive
                                ? "bg-white border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                                : "bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300"
                            }`}
                          >
                            {isActive ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminPortalShell>
  );
}
