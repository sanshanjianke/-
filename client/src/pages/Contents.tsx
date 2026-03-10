import { useEffect, useState } from 'react'
import { Table, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Tag, Switch } from 'antd'
import { PlusOutlined, DeleteOutlined, SyncOutlined } from '@ant-design/icons'
import { contentApi, accountApi } from '../services/api'

const platforms = [
  { value: 'tieba', label: '百度贴吧' },
  { value: 'zhihu', label: '知乎' },
  { value: 'bilibili', label: 'B站' },
  { value: 'csdn', label: 'CSDN' },
  { value: 'github', label: 'GitHub' },
  { value: 'discord', label: 'Discord' }
]

const contentTypes = [
  { value: 'post', label: '帖子' },
  { value: 'article', label: '文章' },
  { value: 'video', label: '视频' },
  { value: 'repo', label: '仓库' },
  { value: 'channel', label: '频道' }
]

export function Contents() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [modalVisible, setModalVisible] = useState(false)
  const [form] = Form.useForm()

  const fetchData = async () => {
    setLoading(true)
    try {
      const result: any = await contentApi.getAll({ page, pageSize })
      setData(result.data || [])
      setTotal(result.total || 0)
    } catch (error: any) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchAccounts = async () => {
    try {
      const result: any = await accountApi.getAll()
      setAccounts(result.data || [])
    } catch (error) {
      console.error('Failed to fetch accounts:', error)
    }
  }

  useEffect(() => {
    fetchData()
    fetchAccounts()
  }, [page, pageSize])

  const handleCreate = async (values: any) => {
    try {
      await contentApi.create(values)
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
      await contentApi.delete(id)
      message.success('删除成功')
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const handleToggle = async (id: string, active: boolean) => {
    try {
      if (active) {
        await contentApi.enable(id)
      } else {
        await contentApi.disable(id)
      }
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const columns = [
    {
      title: '平台',
      dataIndex: 'platform',
      key: 'platform',
      render: (platform: string) => {
        const p = platforms.find(item => item.value === platform)
        return p?.label || platform
      }
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => {
        const t = contentTypes.find(item => item.value === type)
        return t?.label || type
      }
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title'
    },
    {
      title: 'URL',
      dataIndex: 'url',
      key: 'url',
      ellipsis: true,
      render: (url: string) => (
        <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'active' ? 'success' : 'default'}>
          {status === 'active' ? '监控中' : '已停止'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Switch
            checked={record.status === 'active'}
            onChange={(checked) => handleToggle(record.id, checked)}
          />
          <Button
            type="link"
            icon={<SyncOutlined />}
            onClick={() => contentApi.refresh(record.id)}
          >
            刷新
          </Button>
          <Popconfirm
            title="确定删除此监控内容？"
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
          添加监控内容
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
        title="添加监控内容"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="accountId" label="关联账号" rules={[{ required: true }]}>
            <Select placeholder="选择账号">
              {accounts.map(a => (
                <Select.Option key={a.id} value={a.id}>{a.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="platform" label="平台" rules={[{ required: true }]}>
            <Select options={platforms} placeholder="请选择平台" />
          </Form.Item>
          <Form.Item name="type" label="类型" rules={[{ required: true }]}>
            <Select options={contentTypes} placeholder="请选择类型" />
          </Form.Item>
          <Form.Item name="url" label="URL" rules={[{ required: true }]}>
            <Input placeholder="请输入内容URL" />
          </Form.Item>
          <Form.Item name="title" label="标题">
            <Input placeholder="请输入标题（可选）" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}