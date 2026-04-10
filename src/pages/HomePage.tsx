import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { 
  Upload, FileText, CheckCircle, Zap, ArrowRight, Sparkles,
  Search, Download, Package
} from 'lucide-react'

export function HomePage() {
  const navigate = useNavigate()

  useEffect(() => {
    navigate('/dashboard')
  }, [navigate])

  const features = [
    {
      icon: Upload,
      title: 'Multi-Format Upload',
      description: 'Upload PDFs, images, or ZIP files - even multiple at once',
    },
    {
      icon: Search,
      title: 'Smart Search',
      description: 'Search by vehicle number, insurer, owner name, and more',
    },
    {
      icon: Download,
      title: 'Excel Export',
      description: 'Export all extracted data to Excel with one click',
    },
    {
      icon: Zap,
      title: 'Auto Extraction',
      description: 'Automatically extracts 15+ insurance fields from documents',
    },
  ]

  const extractedFields = [
    'Insurance Number', 'Policy Start Date', 'Policy Expiry Date',
    'Insurer Name', 'Premium Amount', 'Coverage Type', 'Policy Type',
    'Vehicle Registration Number', 'Vehicle Make & Model',
    'Engine Number', 'Chassis Number', 'Owner Name', 'IDV', 'Add-ons', 'Claim Status'
  ]

  return (
    <div className="min-h-screen">
      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        <div className="absolute inset-0 gradient-mesh" />
        <div className="relative max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-full text-blue-600 text-sm font-medium mb-6"
            >
              <Sparkles className="h-4 w-4" />
              AI-Powered Insurance Document Processing
            </motion.div>

            <h1 className="text-5xl md:text-7xl font-bold text-slate-900 mb-6 leading-tight">
              Extract Data from
              <span className="bg-gradient-to-r from-blue-600 to-emerald-500 bg-clip-text text-transparent">
                {' '}Insurance Docs
              </span>
            </h1>

            <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10">
              Upload PDF, images, or ZIP files. Get 15+ extracted fields including vehicle details, 
              policy dates, premium, and more. Export to Excel instantly.
            </p>

            <Button size="lg" className="text-lg px-8" onClick={() => navigate('/dashboard')}>
              Go to Dashboard
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </motion.div>
        </div>
      </section>

      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
            Extracted Fields
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {extractedFields.map((field, i) => (
              <motion.div
                key={field}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="border-0 shadow-sm">
                  <CardContent className="py-3 px-4 flex items-center gap-3">
                    <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                    <span className="text-sm font-medium text-slate-700">{field}</span>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 h-full">
                  <CardContent className="pt-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500/10 to-emerald-500/10 rounded-xl flex items-center justify-center mb-4">
                      <feature.icon className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900 mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-slate-600">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-8">
            Supported Formats
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: FileText, title: 'PDF', desc: 'Single or multi-page PDFs', color: 'text-red-500' },
              { icon: Upload, title: 'Images', desc: 'PNG, JPG, WEBP', color: 'text-blue-500' },
              { icon: Package, title: 'ZIP', desc: 'Bulk PDF upload', color: 'text-amber-500' },
            ].map((format, i) => (
              <motion.div
                key={format.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="border-0 shadow-md">
                  <CardContent className="py-8 text-center">
                    <format.icon className={`h-12 w-12 mx-auto mb-4 ${format.color}`} />
                    <h3 className="font-semibold text-slate-900 mb-1">{format.title}</h3>
                    <p className="text-sm text-slate-500">{format.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-8 px-4 border-t border-slate-200">
        <div className="max-w-6xl mx-auto text-center text-slate-500 text-sm">
          <p>© 2024 Insurance Document Manager. Powered by Tesseract.js</p>
        </div>
      </footer>
    </div>
  )
}
