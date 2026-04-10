import { useState, useEffect, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { 
  getDocuments, 
  deleteDocument, 
  getExtractedData, 
  exportToExcel,
  type InsuranceDocument, 
  type ExtractedData 
} from '@/lib/storage'
import { processFile } from '@/lib/ocr'
import { checkForDuplicate } from '@/lib/duplicateDetection'
import { retryDocument, getRetryState } from '@/lib/retry'
import { getQualityLabel, getQualityColor } from '@/lib/scanQuality'
import { FIELD_GROUPS, FIELD_LABELS } from '@/lib/extraction'
import { toast } from 'react-hot-toast'
import { 
  Upload, FileText, Trash2, Copy, Download, Eye, X, 
  Loader2, CheckCircle, AlertCircle, Image as ImageIcon, 
  Search, Package, RefreshCw, Clock, ChevronDown, ChevronRight,
  Car, Calendar, DollarSign, User, Hash, Building, File, Mail, Phone,
  AlertTriangle, RotateCcw, Filter, Check, Shield, Sparkles, 
  FileCheck, Clock3, Ban, Files, Wand2, Zap, Layers
} from 'lucide-react'
import { format } from 'date-fns'

interface DocumentWithExtracted extends InsuranceDocument {
  extracted?: ExtractedData | null
}

const statCards = [
  { key: 'total', label: 'Total Documents', icon: Files, gradient: 'from-blue-500 to-indigo-600', bgGradient: 'from-blue-50 to-indigo-50' },
  { key: 'processed', label: 'Processed', icon: FileCheck, gradient: 'from-emerald-500 to-teal-600', bgGradient: 'from-emerald-50 to-teal-50' },
  { key: 'pending', label: 'Processing', icon: Clock3, gradient: 'from-amber-500 to-orange-600', bgGradient: 'from-amber-50 to-orange-50' },
  { key: 'failed', label: 'Failed', icon: Ban, gradient: 'from-red-500 to-rose-600', bgGradient: 'from-red-50 to-rose-50' },
]

export function DashboardPage() {
  const [documents, setDocuments] = useState<DocumentWithExtracted[]>([])
  const [selectedDoc, setSelectedDoc] = useState<DocumentWithExtracted | null>(null)
  const [processing, setProcessing] = useState(false)
  const [processingProgress, setProcessingProgress] = useState(0)
  const [currentFile, setCurrentFile] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [showPreview, setShowPreview] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})
  const [showDuplicates, setShowDuplicates] = useState(false)
  const [pendingDuplicates, setPendingDuplicates] = useState<{ file: File; check: any }[]>([])
  const [retryingDoc, setRetryingDoc] = useState<string | null>(null)

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    const docs = await getDocuments()
    const docsWithExtracted = await Promise.all(
      docs.map(async (doc) => {
        const extracted = await getExtractedData(doc.id)
        return { ...doc, extracted }
      })
    )
    setDocuments(docsWithExtracted)
  }

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return
    const duplicatesToCheck = await Promise.all(
      acceptedFiles.map(async (file) => {
        const check = await checkForDuplicate(file)
        return { file, check }
      })
    )
    const duplicates = duplicatesToCheck.filter(d => d.check.isDuplicate && d.check.similarity >= 85)
    if (duplicates.length > 0) {
      setPendingDuplicates(duplicates)
      setShowDuplicates(true)
      return
    }
    await processFiles(acceptedFiles)
  }, [])

  const processFiles = async (acceptedFiles: File[]) => {
    setProcessing(true)
    setProcessingProgress(0)
    for (let i = 0; i < acceptedFiles.length; i++) {
      const file = acceptedFiles[i]
      setCurrentFile(file.name)
      try {
        await processFile(file, (progress) => {
          setProcessingProgress(Math.round((i * 100 + progress) / acceptedFiles.length))
        })
        toast.success(`Processed: ${file.name}`)
      } catch (error) {
        toast.error(`Failed: ${file.name}`)
      }
    }
    await loadDocuments()
    setProcessing(false)
    setProcessingProgress(0)
    setCurrentFile('')
    toast.success('All files processed!')
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
      'application/zip': ['.zip'],
      'application/x-zip-compressed': ['.zip'],
    },
    multiple: true,
  })

  const handleExport = async () => {
    try {
      await exportToExcel()
      toast.success('Exported to Excel!')
    } catch (error) {
      toast.error('Export failed')
    }
  }

  const handleDelete = async (id: string) => {
    await deleteDocument(id)
    await loadDocuments()
    toast.success('Document deleted')
  }

  const handleRetry = async (docId: string) => {
    setRetryingDoc(docId)
    try {
      const result = await retryDocument(docId, (progress) => {
        setProcessingProgress(progress)
      })
      if (result.success) {
        toast.success('Document reprocessed successfully')
      } else {
        toast.error(result.error || 'Retry failed')
      }
      await loadDocuments()
    } catch (error) {
      toast.error('Retry failed')
    }
    setRetryingDoc(null)
    setProcessingProgress(0)
  }

  const handleSkipDuplicates = async () => {
    const uniqueFiles = pendingDuplicates.filter(d => !d.check.isDuplicate || d.check.similarity < 85).map(d => d.file)
    setShowDuplicates(false)
    setPendingDuplicates([])
    if (uniqueFiles.length > 0) {
      await processFiles(uniqueFiles)
    } else {
      toast.error('No unique files to process')
    }
  }

  const handleProcessAll = async () => {
    const allFiles = pendingDuplicates.map(d => d.file)
    setShowDuplicates(false)
    setPendingDuplicates([])
    await processFiles(allFiles)
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  }

  const filteredDocuments = documents.filter(doc => {
    if (filterStatus !== 'all' && doc.status !== filterStatus) return false
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        doc.file_name.toLowerCase().includes(query) ||
        doc.extracted?.vehicle_registration_number?.toLowerCase().includes(query) ||
        doc.extracted?.insurer_name?.toLowerCase().includes(query) ||
        doc.extracted?.owner_name?.toLowerCase().includes(query)
      )
    }
    return true
  })

  const stats = {
    total: documents.length,
    processed: documents.filter(d => d.status === 'completed').length,
    pending: documents.filter(d => d.status === 'pending' || d.status === 'processing').length,
    failed: documents.filter(d => d.status === 'failed').length,
  }

  const getStatusBadge = (doc: DocumentWithExtracted) => {
    if (doc.status === 'completed') {
      return (
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200 hover:bg-emerald-500/20">
            <CheckCircle className="w-3 h-3 mr-1.5" />
            Processed
          </Badge>
          {doc.quality_score !== undefined && doc.quality_score !== null && (
            <span 
              className="text-xs px-2 py-1 rounded-full font-medium border"
              style={{ 
                backgroundColor: `${getQualityColor(doc.quality_score)}15`, 
                color: getQualityColor(doc.quality_score),
                borderColor: `${getQualityColor(doc.quality_score)}30`
              }}
            >
              {getQualityLabel(doc.quality_score)}
            </span>
          )}
        </div>
      )
    }
    if (doc.status === 'processing') {
      return (
        <Badge className="bg-blue-500/10 text-blue-700 border-blue-200">
          <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
          Processing
        </Badge>
      )
    }
    if (doc.status === 'failed') {
      const retryState = getRetryState(doc)
      const canRetryNow = retryState.status === 'idle' || (retryState.status === 'scheduled' && retryState.nextRetryAt && new Date(retryState.nextRetryAt) <= new Date())
      return (
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className="bg-red-500/10 text-red-700 border-red-200">
            <AlertCircle className="w-3 h-3 mr-1.5" />
            Failed
          </Badge>
          {doc.is_duplicate && (
            <Badge className="bg-amber-500/10 text-amber-700 border-amber-200">
              <AlertTriangle className="w-3 h-3 mr-1" />
              Duplicate
            </Badge>
          )}
          {canRetryNow && (
            <Button 
              size="sm" 
              variant="outline" 
              className="h-7 px-2.5 text-xs border-slate-200 hover:bg-slate-50"
              onClick={(e) => { e.stopPropagation(); handleRetry(doc.id); }}
              disabled={retryingDoc === doc.id}
            >
              {retryingDoc === doc.id ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <RotateCcw className="w-3 h-3 mr-1" />
              )}
              Retry
            </Button>
          )}
        </div>
      )
    }
    return (
      <Badge className="bg-slate-500/10 text-slate-700 border-slate-200">
        <Clock className="w-3 h-3 mr-1.5" />
        Pending
      </Badge>
    )
  }

  const toggleGroup = (groupName: string) => {
    setExpandedGroups(prev => ({ ...prev, [groupName]: !prev[groupName] }))
  }

  const getFieldIcon = (fieldName: string) => {
    if (fieldName.includes('date') || fieldName.includes('invoice')) return <Calendar className="w-3.5 h-3.5" />
    if (fieldName.includes('email')) return <Mail className="w-3.5 h-3.5" />
    if (fieldName.includes('mobile') || fieldName.includes('phone')) return <Phone className="w-3.5 h-3.5" />
    if (fieldName.includes('vehicle') || fieldName.includes('make') || fieldName.includes('model') || fieldName.includes('engine') || fieldName.includes('chassis') || fieldName.includes('rto')) return <Car className="w-3.5 h-3.5" />
    if (fieldName.includes('premium') || fieldName.includes('idv') || fieldName.includes('amount')) return <DollarSign className="w-3.5 h-3.5" />
    if (fieldName.includes('name') && !fieldName.includes('file')) return <User className="w-3.5 h-3.5" />
    if (fieldName.includes('insurer') || fieldName.includes('company')) return <Building className="w-3.5 h-3.5" />
    if (fieldName.includes('number') || fieldName.includes('code')) return <Hash className="w-3.5 h-3.5" />
    if (fieldName.includes('address')) return <File className="w-3.5 h-3.5" />
    return <FileText className="w-3.5 h-3.5" />
  }

  return (
    <div className="min-h-screen pt-16 pb-12 bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="mb-10 pt-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-slate-900 via-slate-700 to-slate-900 bg-clip-text text-transparent">
                  DocuScan
                </h1>
                <p className="text-slate-500 text-sm mt-0.5">Insurance Document Intelligence</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                variant="outline" 
                className="h-10 px-4 border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-xl"
                onClick={loadDocuments}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
              <Button 
                className="h-10 px-5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 rounded-xl shadow-lg shadow-indigo-500/25 border-0"
                onClick={handleExport}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.1 }} 
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
            >
              <Card className="border-0 shadow-lg shadow-slate-200/50 rounded-2xl overflow-hidden hover:shadow-xl hover:shadow-slate-200/60 transition-all duration-300">
                <CardContent className="p-0">
                  <div className={`h-1.5 bg-gradient-to-r ${stat.gradient}`} />
                  <div className="p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{stat.label}</p>
                        <p className="text-3xl font-bold text-slate-900 mt-1.5">{stats[stat.key as keyof typeof stats]}</p>
                      </div>
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${stat.bgGradient} flex items-center justify-center`}>
                        <stat.icon className={`w-5 h-5 bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`} />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.2 }} 
          className="grid lg:grid-cols-5 gap-6 mb-8"
        >
          <Card className="lg:col-span-3 border-0 shadow-xl shadow-slate-200/60 rounded-2xl overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
            <CardHeader className="pb-3 pt-5 px-6">
              <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/10 to-indigo-500/10 flex items-center justify-center">
                  <Upload className="w-4 h-4 text-blue-600" />
                </div>
                Upload Documents
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <div 
                {...getRootProps()} 
                className={`
                  relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 cursor-pointer
                  ${isDragActive 
                    ? 'border-indigo-400 bg-indigo-50/50 scale-[1.02]' 
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                  }
                `}
              >
                <input {...getInputProps()} />
                {processing ? (
                  <div className="flex flex-col items-center py-4">
                    <div className="relative w-16 h-16 mb-4">
                      <div className="absolute inset-0 rounded-full border-4 border-slate-100" />
                      <div 
                        className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin" 
                        style={{ animationDuration: '1s' }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-lg font-bold text-indigo-600">{processingProgress}%</span>
                      </div>
                    </div>
                    <p className="text-slate-600 font-medium mb-2">{currentFile}</p>
                    <p className="text-xs text-slate-400">Processing document...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center py-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center mb-4">
                      <Wand2 className="w-8 h-8 text-indigo-500" />
                    </div>
                    <p className="text-base font-semibold text-slate-700 mb-1.5">Drop files here or click to upload</p>
                    <p className="text-sm text-slate-400">PDF, Images, ZIP • Multiple files supported</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2 border-0 shadow-xl shadow-slate-200/60 rounded-2xl overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
            <CardHeader className="pb-3 pt-5 px-6">
              <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500/10 to-teal-500/10 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                </div>
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 pb-6 space-y-3">
              <button className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all duration-200 group">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Zap className="w-5 h-5 text-indigo-600" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">Process All Pending</p>
                  <p className="text-xs text-slate-400">Re-try failed documents</p>
                </div>
              </button>
              <button className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/30 transition-all duration-200 group">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Layers className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">View Duplicates</p>
                  <p className="text-xs text-slate-400">Find similar documents</p>
                </div>
              </button>
              <button className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-amber-200 hover:bg-amber-50/30 transition-all duration-200 group">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Download className="w-5 h-5 text-amber-600" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">Bulk Export</p>
                  <p className="text-xs text-slate-400">Download all extracted data</p>
                </div>
              </button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.3 }}
        >
          <Card className="border-0 shadow-xl shadow-slate-200/60 rounded-2xl overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-slate-400 via-slate-500 to-slate-600" />
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-5 pb-4 px-6">
              <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                  <Files className="w-4 h-4 text-slate-600" />
                </div>
                Documents
                <Badge variant="secondary" className="ml-2 rounded-full px-2.5 py-0.5 text-xs">
                  {filteredDocuments.length}
                </Badge>
              </CardTitle>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input 
                    placeholder="Search documents..." 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)} 
                    className="pl-10 h-10 w-full sm:w-64 rounded-xl border-slate-200 focus:border-indigo-300 focus:ring-indigo-100"
                  />
                </div>
                <select 
                  value={filterStatus} 
                  onChange={(e) => setFilterStatus(e.target.value)} 
                  className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm focus:border-indigo-300 focus:ring-indigo-100"
                >
                  <option value="all">All Status</option>
                  <option value="completed">Processed</option>
                  <option value="processing">Processing</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-6">
              {filteredDocuments.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="w-20 h-20 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
                    <FileText className="h-10 w-10 text-slate-300" />
                  </div>
                  <p className="text-slate-500 font-medium">No documents found</p>
                  <p className="text-sm text-slate-400 mt-1">Upload your first insurance document to get started</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="text-left py-3.5 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider">Document</th>
                        <th className="text-left py-3.5 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Vehicle No.</th>
                        <th className="text-left py-3.5 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Insurer</th>
                        <th className="text-left py-3.5 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Processed</th>
                        <th className="text-left py-3.5 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                        <th className="text-left py-3.5 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence>
                        {filteredDocuments.map((doc, index) => (
                          <motion.tr 
                            key={doc.id} 
                            initial={{ opacity: 0, y: 10 }} 
                            animate={{ opacity: 1, y: 0 }} 
                            exit={{ opacity: 0 }} 
                            transition={{ delay: index * 0.02 }}
                            className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
                          >
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3.5">
                                <div className="w-11 h-11 rounded-xl flex items-center justify-center">
                                  {doc.file_type === 'pdf' ? (
                                    <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center">
                                      <FileText className="h-5 w-5 text-red-500" />
                                    </div>
                                  ) : doc.file_type === 'zip' ? (
                                    <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center">
                                      <Package className="h-5 w-5 text-amber-500" />
                                    </div>
                                  ) : (
                                    <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                                      <ImageIcon className="h-5 w-5 text-blue-500" />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <p className="font-medium text-slate-800 truncate max-w-[200px]">{doc.file_name}</p>
                                  <p className="text-xs text-slate-400">{format(new Date(doc.created_at), 'MMM d, yyyy HH:mm')}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <span className="font-mono text-sm bg-slate-50 px-2.5 py-1 rounded-lg text-slate-700">
                                {doc.extracted?.vehicle_registration_number || '-'}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="text-sm text-slate-600">{doc.extracted?.insurer_name || '-'}</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="text-sm text-slate-500">
                                {doc.processed_at ? format(new Date(doc.processed_at), 'MMM d, HH:mm') : '-'}
                              </span>
                            </td>
                            <td className="py-4 px-4">{getStatusBadge(doc)}</td>
                            <td className="py-4 px-4">
                              <div className="flex gap-1.5">
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8 hover:bg-slate-100 rounded-lg"
                                  onClick={() => { setSelectedDoc(doc); setShowPreview(true); }}
                                >
                                  <Eye className="h-4 w-4 text-slate-500" />
                                </Button>
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8 hover:bg-red-50 rounded-lg"
                                  onClick={() => handleDelete(doc.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-red-400 hover:text-red-600" />
                                </Button>
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <AnimatePresence>
        {showDuplicates && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setShowDuplicates(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.9, opacity: 0, y: 20 }} 
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6 text-amber-500" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Duplicate Files Detected</h3>
                  <p className="text-sm text-slate-500">{pendingDuplicates.length} file(s) may be duplicates</p>
                </div>
              </div>
              
              <div className="space-y-2.5 max-h-56 overflow-auto mb-5">
                {pendingDuplicates.map((item, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 rounded-xl">
                    <p className="font-medium text-slate-800 text-sm">{item.file.name}</p>
                    <p className="text-xs text-amber-600 mt-1">{item.check.message}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  className="flex-1 h-11 rounded-xl border-slate-200 hover:bg-slate-50" 
                  onClick={handleSkipDuplicates}
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Skip Duplicates
                </Button>
                <Button 
                  className="flex-1 h-11 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 border-0" 
                  onClick={handleProcessAll}
                >
                  <Check className="w-4 h-4 mr-2" />
                  Process All
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPreview && selectedDoc && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm"
            onClick={() => setShowPreview(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }} 
              className="bg-white rounded-2xl shadow-2xl max-w-7xl w-full max-h-[95vh] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{selectedDoc.file_name}</h3>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    {getStatusBadge(selectedDoc)}
                    {selectedDoc.extracted?.confidence_score && (
                      <span className="text-sm text-slate-500">
                        Confidence: {Math.round(selectedDoc.extracted.confidence_score * 100)}%
                      </span>
                    )}
                    {selectedDoc.quality_score !== undefined && selectedDoc.quality_score !== null && (
                      <span 
                        className="text-xs px-2.5 py-1 rounded-full font-medium border"
                        style={{ 
                          backgroundColor: `${getQualityColor(selectedDoc.quality_score)}15`, 
                          color: getQualityColor(selectedDoc.quality_score),
                          borderColor: `${getQualityColor(selectedDoc.quality_score)}30`
                        }}
                      >
                        Quality: {getQualityLabel(selectedDoc.quality_score)} ({selectedDoc.quality_score}%)
                      </span>
                    )}
                    {selectedDoc.processing_time_ms && (
                      <span className="text-xs text-slate-400">
                        Processed in {Math.round(selectedDoc.processing_time_ms / 1000)}s
                      </span>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100" onClick={() => setShowPreview(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {selectedDoc.error_message && (
                <div className="mx-5 mt-4 p-4 bg-red-50 border border-red-100 rounded-xl">
                  <div className="flex items-center gap-2 text-red-700 font-medium mb-1.5">
                    <AlertCircle className="h-4 w-4" />
                    Processing Error
                  </div>
                  <p className="text-sm text-red-600">{selectedDoc.error_message}</p>
                  {selectedDoc.retry_count !== undefined && selectedDoc.retry_count > 0 && (
                    <p className="text-xs text-red-500 mt-1.5">Retry attempts: {selectedDoc.retry_count}/{selectedDoc.max_retries || 3}</p>
                  )}
                </div>
              )}

              {selectedDoc.quality_issues && selectedDoc.quality_issues.length > 0 && (
                <div className="mx-5 mt-4 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                  <div className="flex items-center gap-2 text-amber-700 font-medium mb-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    Quality Issues
                  </div>
                  <ul className="text-sm text-amber-600 list-disc list-inside space-y-0.5">
                    {selectedDoc.quality_issues.map((issue, idx) => (
                      <li key={idx}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-1 overflow-hidden min-h-0">
                <div className="w-1/3 bg-slate-50 border-r border-slate-100 p-4 overflow-auto">
                  {selectedDoc.file_type === 'pdf' || selectedDoc.file_name.toLowerCase().endsWith('.pdf') ? (
                    <iframe src={selectedDoc.file_url} className="w-full h-full rounded-xl" title="PDF Preview" />
                  ) : (
                    <img src={selectedDoc.file_url} alt={selectedDoc.file_name} className="w-full h-auto rounded-xl" />
                  )}
                </div>
                <div className="w-2/3 p-5 overflow-auto">
                  <div className="space-y-3">
                    {FIELD_GROUPS.map((group) => (
                      <div key={group.name} className="border border-slate-100 rounded-xl overflow-hidden">
                        <button 
                          onClick={() => toggleGroup(group.name)} 
                          className="w-full flex items-center justify-between p-3.5 bg-slate-50/50 hover:bg-slate-100 transition-colors"
                        >
                          <span className="font-semibold text-slate-700">{group.name}</span>
                          {expandedGroups[group.name] ? (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        {expandedGroups[group.name] !== false && (
                          <div className="p-3.5 grid grid-cols-2 gap-3">
                            {group.fields.map((field) => {
                              const value = selectedDoc.extracted?.[field as keyof typeof selectedDoc.extracted]
                              return (
                                <div 
                                  key={field} 
                                  className={`p-2.5 rounded-lg ${value ? 'bg-white border border-slate-100' : 'bg-slate-50/50'}`}
                                >
                                  <div className="flex items-center gap-1.5 text-slate-400 mb-1.5">
                                    {getFieldIcon(field)}
                                    <span className="text-xs font-medium">{FIELD_LABELS[field] || field}</span>
                                  </div>
                                  <p className={`text-sm font-medium ${value ? 'text-slate-800' : 'text-slate-300'}`}>
                                    {value || '-'}
                                  </p>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2.5 mt-5 pt-4 border-t border-slate-100">
                    <Button 
                      variant="outline" 
                      className="h-9 px-4 rounded-lg border-slate-200 hover:bg-slate-50"
                      onClick={() => copyToClipboard(selectedDoc.ocr_text || '')}
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Copy OCR
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-9 px-4 rounded-lg border-slate-200 hover:bg-slate-50"
                      onClick={() => { 
                        const fields = FIELD_GROUPS.flatMap(g => g.fields); 
                        const text = fields.map(f => `${FIELD_LABELS[f]}: ${selectedDoc.extracted?.[f as keyof typeof selectedDoc.extracted] || '-'}`).join('\n'); 
                        copyToClipboard(text); 
                      }}
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Copy All Data
                    </Button>
                  </div>

                  {selectedDoc.ocr_text && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <h4 className="font-medium text-slate-800 mb-2.5 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400" />
                        Raw OCR Text
                      </h4>
                      <Textarea 
                        value={selectedDoc.ocr_text} 
                        readOnly 
                        className="h-28 text-xs font-mono rounded-xl border-slate-200 bg-slate-50" 
                      />
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
