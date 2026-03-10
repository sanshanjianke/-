import { useEffect, useState } from 'react'
import { Table, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Tag, Spin } from 'antd'
import { PlusOutlined, DeleteOutlined, ApiOutlined } from '@ant-design/icons'
import { aiApi } from '../services/api'

const providers = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'openai-compatible', label: 'OpenAI兼容 (中转/自定义)' },
  { value: 'claude', label: 'Claude (Anthropic)' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'qwen', label: '通义千问' },
  { value: 'google', label: 'Google AI' },
  { value: 'ollama', label: 'Ollama (本地)' }
]

export function AIConfig() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [modalVisible, setModalVisible] = useState(false)
  const [testLoading, setTestLoading] = useState<string | null>(null)
  const [form] = Form.useForm()

  const fetchData = async () => {
    setLoading(true)
    try {
      const result: any = await aiApi.getAll({ page, pageSize })
      setData(result.data || [])
      setTotal(result.total || 0)
    } catch (error: any) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [page, pageSize])

  const handleCreate = async (values: any) => {
    try {
      await aiApi.create(values)
      message.success('添加成功')
      setModalVisible(false)
      form.resetFields()
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await aiApi.delete(id)
      message.success('删除成功')
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const handleTest = async (id: string) => {
    setTestLoading(id)
    try {
      const result: any = await aiApi.test(id)
      if (result.success) {
        message.success(`连接成功 (${result.latency}ms)`)
      } else {
        message.error(result.message)
      }
    } catch (error: any) {
      message.error(error.message)
    } finally {
      setTestLoading(null)
    }
  }

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '提供商',
      dataIndex: 'provider',
      key: 'provider',
      render: (provider: string) => {
        const p = providers.find(item => item.value === provider)
        return p?.label || provider
      }
    },
    {
      title: '模型',
      dataIndex: 'model',
      key: 'model'
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'success' : 'default'}>
          {isActive ? '启用' : '禁用'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={testLoading === record.id ? <Spin size="small" /> : <ApiOutlined />}
            onClick={() => handleTest(record.id)}
            disabled={testLoading !== null}
          >
            测试
          </Button>
          <Popconfirm
            title="确定删除此配置？"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalVisible(true)}>
          添加AI配置
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          onChange: (p, ps) => { setPage(p); setPageSize(ps) }
        }}
      />

      <Modal
        title="添加AI配置"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="name" label="配置名称" rules={[{ required: true }]}>
            <Input placeholder="如：GPT-4o生产环境" />
          </Form.Item>
          <Form.Item name="provider" label="提供商" rules={[{ required: true }]}>
            <Select options={providers} placeholder="请选择提供商" />
          </Form.Item>
          <Form.Item name="model" label="模型" rules={[{ required: true }]}>
            <Input placeholder="如：gpt-4o, claude-sonnet-4-6" />
          </Form.Item>
          <Form.Item name="apiKey" label="API Key" rules={[{ required: true }]}>
            <Input.Password placeholder="请输入API Key" />
          </Form.Item>
          <Form.Item name="baseUrl" label="自定义URL（可选）">
            <Input placeholder="自定义API地址，如使用代理或本地部署" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}