import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { InsuranceDocument, ExtractedData } from '@/types'

interface AuthState {
  user: { id: string; email: string } | null
  isAuthenticated: boolean
  setUser: (user: { id: string; email: string } | null) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: 'auth-storage',
    }
  )
)

interface DocumentState {
  documents: InsuranceDocument[]
  extractedData: Record<string, ExtractedData>
  currentDocument: InsuranceDocument | null
  isProcessing: boolean
  setDocuments: (documents: InsuranceDocument[]) => void
  addDocument: (document: InsuranceDocument) => void
  updateDocument: (id: string, updates: Partial<InsuranceDocument>) => void
  removeDocument: (id: string) => void
  setCurrentDocument: (document: InsuranceDocument | null) => void
  setIsProcessing: (isProcessing: boolean) => void
}

export const useDocumentStore = create<DocumentState>((set) => ({
  documents: [],
  extractedData: {},
  currentDocument: null,
  isProcessing: false,
  setDocuments: (documents) => set({ documents }),
  addDocument: (document) => set((state) => ({ 
    documents: [document, ...state.documents] 
  })),
  updateDocument: (id, updates) => set((state) => ({
    documents: state.documents.map((doc) =>
      doc.id === id ? { ...doc, ...updates } : doc
    ),
  })),
  removeDocument: (id) => set((state) => ({
    documents: state.documents.filter((doc) => doc.id !== id),
  })),
  setCurrentDocument: (document) => set({ currentDocument: document }),
  setIsProcessing: (isProcessing) => set({ isProcessing }),
}))
