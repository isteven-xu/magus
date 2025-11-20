import React from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { useConfig } from '@/contexts/ConfigContext'
import { AppBarContext } from '@/contexts/AppBarContext'
import Editor from '@monaco-editor/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Folder, FileText, Terminal, Code, File, Plus, ArrowLeft, Database, Trash2 } from 'lucide-react'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useSimpleToast } from '@/components/ui/simple-toast'

function useList(path: string, remoteNode: string) {
  const url = `/fs/dags/list?path=${encodeURIComponent(path)}`
  const { fetcher } = useSWRConfig()
  const { data, error, mutate } = useSWR<any>(url, { fetcher })
  return { data, error, mutate }
}

async function fetchJson(path: string, init?: RequestInit) {
  const res = await fetch(`${getConfig().apiURL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.message || res.statusText)
  return data
}

export default function CodeEditorPage() {
  const config = useConfig()
  const appBar = React.useContext(AppBarContext)
  const [cwd, setCwd] = React.useState('')
  const [selectedPath, setSelectedPath] = React.useState<string>('')
  const [selectedListPath, setSelectedListPath] = React.useState<string>('')
  const [content, setContent] = React.useState<string>('')
  const [loading, setLoading] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [search, setSearch] = React.useState('')
  const [creationOpen, setCreationOpen] = React.useState(false)
  const [creationType, setCreationType] = React.useState<'dir' | 'py' | 'sh' | 'sql' | 'yaml'>('py')
  const [creationName, setCreationName] = React.useState('')
  const [parentDir, setParentDir] = React.useState<string>('')
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const remoteNode = String(appBar?.selectedRemoteNode || 'local')
  const { showToast } = useSimpleToast()

  React.useEffect(() => {
    appBar?.setTitle('代码编辑器')
  }, [])

  const { data: listData, mutate } = useList(cwd, remoteNode)

  const fileIcon = (name: string, isDir: boolean) => {
    if (isDir) return <Folder className="h-4 w-4 text-muted-foreground" />
    const lower = name.toLowerCase()
    if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return <FileText className="h-4 w-4 text-blue-600" />
    if (lower.endsWith('.py')) return <Code className="h-4 w-4 text-emerald-600" />
    if (lower.endsWith('.sh')) return <Terminal className="h-4 w-4 text-orange-600" />
    if (lower.endsWith('.sql')) return <Database className="h-4 w-4 text-indigo-600" />
    return <File className="h-4 w-4 text-muted-foreground" />
  }

  const fileLabel = (name: string, isDir: boolean) => {
    if (isDir) return null
    const lower = name.toLowerCase()
    if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return 'YAML'
    if (lower.endsWith('.py')) return 'Python'
    if (lower.endsWith('.sh')) return 'Shell'
    return null
  }

  const loadFile = async (p: string) => {
    setLoading(true)
    try {
      const data = await fetchJson(`/fs/dags/file?path=${encodeURIComponent(p)}`)
      setSelectedPath(p)
      setContent(data.content || '')
    } finally {
      setLoading(false)
    }
  }

  const saveFile = async () => {
    if (!selectedPath) return
    setSaving(true)
    try {
      await fetchJson(`/fs/dags/file?path=${encodeURIComponent(selectedPath)}`, {
        method: 'PUT',
        body: JSON.stringify({ content }),
      })
      showToast('已保存')
      mutate()
    } finally {
      setSaving(false)
    }
  }

  const ext = selectedPath.split('.').pop() || ''
  const language =
    ext === 'yaml' || ext === 'yml'
      ? 'yaml'
      : ext === 'py'
        ? 'python'
        : ext === 'sh'
          ? 'shell'
          : ext === 'sql'
            ? 'sql'
            : 'plaintext'

  const items = (listData?.items || [])
    .filter((it: any) => !String(it.name).startsWith('.'))
    .filter((it: any) => {
      if (!search) return true
      return String(it.name).toLowerCase().includes(search.toLowerCase())
    })

  const [editorTheme, setEditorTheme] = React.useState(
    document.documentElement.classList.contains('dark') ? 'vs-dark' : 'vs'
  )

  React.useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'class') {
          setEditorTheme(document.documentElement.classList.contains('dark') ? 'vs-dark' : 'vs')
        }
      }
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return (
    <div className="flex h-[calc(100vh-100px)] gap-3 mt-2">
      <div className="w-64 flex-shrink-0 h-full flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索" />
          <Button variant="outline" aria-label="返回上一层" onClick={() => {
            setCwd((prev) => {
              if (!prev) return ''
              const parts = prev.replace(/\/+$/,'').split('/')
              parts.pop()
              return parts.join('/')
            })
            setSelectedPath('')
            setSelectedListPath('')
          }}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={() => { setParentDir(''); setCreationOpen(true); }} aria-label="新增">
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="删除"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <Dialog open={creationOpen} onOpenChange={(open) => setCreationOpen(open)}>
          <DialogContent className="sm:max-w-[420px]">
            <DialogHeader>
              <DialogTitle>新增</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-4 gap-2">
              <button
                className={`border rounded p-3 flex flex-col items-center gap-1 hover:bg-muted ${creationType==='dir'?'bg-emerald-100 dark:bg-emerald-900/20':''}`}
                onClick={() => setCreationType('dir')}
                aria-pressed={creationType==='dir'}
              >
                <Folder className="h-5 w-5" />
                <span className="text-xs">文件夹</span>
              </button>
              <button
                className={`border rounded p-3 flex flex-col items-center gap-1 hover:bg-muted ${creationType==='py'?'bg-sky-100 dark:bg-sky-900/20':''}`}
                onClick={() => setCreationType('py')}
                aria-pressed={creationType==='py'}
              >
                <Code className="h-5 w-5" />
                <span className="text-xs">Python</span>
              </button>
              <button
                className={`border rounded p-3 flex flex-col items-center gap-1 hover:bg-muted ${creationType==='sh'?'bg-sky-100 dark:bg-sky-900/20':''}`}
                onClick={() => setCreationType('sh')}
                aria-pressed={creationType==='sh'}
              >
                <Terminal className="h-5 w-5" />
                <span className="text-xs">Shell</span>
              </button>
              <button
                className={`border rounded p-3 flex flex-col items-center gap-1 hover:bg-muted ${creationType==='sql'?'bg-emerald-100 dark:bg-emerald-900/20':''}`}
                onClick={() => setCreationType('sql')}
                aria-pressed={creationType==='sql'}
              >
                <Database className="h-5 w-5" />
                <span className="text-xs">SQL</span>
              </button>
              <button
                className={`border rounded p-3 flex flex-col items-center gap-1 hover:bg-muted ${creationType==='yaml'?'bg-emerald-100 dark:bg-emerald-900/20':''}`}
                onClick={() => setCreationType('yaml')}
                aria-pressed={creationType==='yaml'}
              >
                <FileText className="h-5 w-5" />
                <span className="text-xs">YAML</span>
              </button>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Input value={creationName} onChange={(e) => setCreationName(e.target.value)} placeholder={creationType === 'dir' ? '文件夹名称' : '文件名称（自动补全扩展名）'} autoFocus />
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => { setCreationOpen(false); setCreationName(''); }}>取消</Button>
              <Button
                type="button"
                onClick={async () => {
                  if (!creationName.trim()) { showToast('请输入名称'); return }
                  const base = parentDir.trim() || ''
                  let fname = creationName
                  if (creationType !== 'dir') {
                    const extMap: Record<string,string> = { py: '.py', sh: '.sh', sql: '.sql', yaml: '.yaml' }
                    const ext = extMap[creationType]!
                    if (!fname.toLowerCase().endsWith(ext)) fname = `${fname}${ext}`
                  }
                  const p = (base ? base.replace(/\/+$/,'') + '/' : '') + (creationType==='dir' ? creationName : fname)
                  try {
                    if (creationType === 'dir') {
                      await fetchJson(`/fs/dags/file?path=${encodeURIComponent(p.replace(/\/+$/,'')+'/.keep')}`, { method: 'PUT', body: JSON.stringify({ content: '' }) })
                      showToast('已创建文件夹')
                    } else {
                      await fetchJson(`/fs/dags/file?path=${encodeURIComponent(p)}`, { method: 'PUT', body: JSON.stringify({ content: '' }) })
                      showToast('已创建文件')
                    }
                  } catch (e) {
                    showToast('创建失败')
                    return
                  }
                  setCreationName('')
                  setParentDir('')
                  setCreationOpen(false)
                  mutate()
                }}
              >
                创建
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog open={deleteOpen} onOpenChange={(open) => setDeleteOpen(open)}>
          <DialogContent className="sm:max-w-[420px]">
            <DialogHeader>
              <DialogTitle>确认删除</DialogTitle>
            </DialogHeader>
            <div className="text-sm">
              {selectedListPath || selectedPath ? `将删除：${selectedListPath || selectedPath}` : '未选择文件或文件夹'}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteOpen(false)}>取消</Button>
              <Button
                type="button"
                onClick={async () => {
                  const target = selectedListPath || selectedPath
                  if (!target) { showToast('未选择文件或文件夹'); return }
                  try {
                    await fetchJson(`/fs/dags/file?path=${encodeURIComponent(target)}`, { method: 'DELETE' })
                    showToast('已删除')
                    setSelectedListPath('')
                    setSelectedPath('')
                    setDeleteOpen(false)
                    mutate()
                  } catch (e: any) {
                    showToast(`删除失败：${e?.message || ''}`)
                  }
                }}
              >
                删除
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <div className="border rounded p-2 flex-1 overflow-auto space-y-1 select-none">
          {items.map((item: any) => (
            <div
              key={item.path}
              className={`flex items-center justify-between py-1 px-1 rounded select-none ${selectedListPath===item.path ? 'bg-primary/15 border-l-2 border-primary' : 'hover:bg-muted'}`}
              onContextMenu={(e) => {
                if (item.isDir) {
                  e.preventDefault()
                  setParentDir(item.path)
                  setCreationOpen(true)
                }
              }}
            >
              <button
                className="flex items-center gap-2 text-left text-sm select-none w-full"
                onClick={() => {
                  setSelectedListPath(item.path)
                  if (!item.isDir) {
                    loadFile(item.path)
                  }
                }}
                onDoubleClick={() => {
                  if (item.isDir) {
                    setCwd(item.path)
                    setSelectedListPath('')
                  } else {
                    loadFile(item.path)
                  }
                }}
              >
                {fileIcon(item.name, item.isDir)}
                <span className="truncate max-w-[180px]">{item.name}</span>
                {fileLabel(item.name, item.isDir) && (
                  <Badge variant="outline" className="text-[10px] h-4 px-1 py-0">
                    {fileLabel(item.name, item.isDir)}
                  </Badge>
                )}
              </button>
              {!item.isDir && (
                <span className="text-xs text-muted-foreground">{item.size}</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Input readOnly value={selectedPath} placeholder="选择文件" />
          <Button onClick={saveFile} disabled={!selectedPath || saving}>保存</Button>
        </div>
        <div className="border rounded overflow-hidden flex-1">
          <Editor
            height="100%"
            language={language}
            value={content}
            onChange={(v) => setContent(v || '')}
            options={{ minimap: { enabled: false } }}
            loading={loading}
            theme={editorTheme}
          />
        </div>
      </div>
    </div>
  )
}