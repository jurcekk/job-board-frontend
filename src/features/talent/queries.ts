"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { meKeys } from "@/features/me/queries";
import { api, type TalentSearch } from "@/lib/api/endpoints";
import type { InviteRequest } from "@/lib/api/requests";
import { useVisitor } from "@/stores/session";

/** Under "me": what a company found is its own, and is forgotten when someone else logs in. */
export const talentKeys = {
  search: (search: TalentSearch) => ["me", "talent", "search", search] as const,
  profile: (publicId: string) => ["me", "talent", publicId] as const,
};

function useIsCompany() {
  return useVisitor().role === "COMPANY";
}

export function useTalentSearch(search: TalentSearch) {
  return useQuery({
    queryKey: talentKeys.search(search),
    queryFn: ({ signal }) => api.searchTalent(search, signal),
    placeholderData: keepPreviousData,
    enabled: useIsCompany(),
  });
}

export function useTalent(publicId: string) {
  return useQuery({ queryKey: talentKeys.profile(publicId), queryFn: () => api.talent(publicId), enabled: useIsCompany() });
}

export function useInvite(publicId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: InviteRequest) => api.invite(publicId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKeys.sentInvitations }),
  });
}
