export interface UserProfile {
  username: string;
  createdAt: string;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  paperIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UserData {
  profile: UserProfile;
  collections: Collection[];
  papers: Record<string, {
    id: string;
    title: string;
    journal?: string;
    summary?: string;
    htmlUrl?: string;
  }>;
}
