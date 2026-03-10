import { useEffect, useState } from 'react'
import { Table, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Tag } from 'antd'
import { PlusOutlined, DeleteOutlined, CheckOutlined } from '@ant-design/icons'
import { accountApi } from '../services/api'

const platforms = [
  { value: 'tieba', label: '百度贴吧' },
  { value: 'zhihu', label: '知乎' },
  { value: 'bilibili', label: 'B站' },
  { value: 'csdn', label: 'CSDN' },
  { value: 'github', label: 'GitHub' },
  { value: 'discord', label: 'Discord' }
]

export function Accounts() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [modalVisible, setModalVisible] = useState(false)
  const [form] = Form.useForm()

  const fetchData = async () => {
    setLoading(true)
    try {
      const result: any = await accountApi.getAll({ page, pageSize })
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
      await accountApi.create(values)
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
      await accountApi.delete(id)
      message.success('删除成功')
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const handleVerify = async (id: string) => {
    try {
      await accountApi.verify(id)
      message.success('验证成功')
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
      title: '名称',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag color={type === 'main' ? 'blue' : 'green'}>
          {type === 'main' ? '主账号' : '子账号'}
        </Tag>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'active' ? 'success' : 'default'}>
          {status === 'active' ? '正常' : '禁用'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleString()
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<CheckOutlined />}
            onClick={() => handleVerify(record.id)}
          >
            验证
          </Button>
          <Popconfirm
            title="确定删除此账号？"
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
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setModalVisible(true)}
        >
          添加账号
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
          onChange: (p, ps) => {
            setPage(p)
            setPageSize(ps)
          }
        }}
      />

      <Modal
        title="添加账号"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item
            name="platform"
            label="平台"
            rules={[{ required: true, message: '请选择平台' }]}
          >
            <Select options={platforms} placeholder="请选择平台" />
          </Form.Item>
          <Form.Item
            name="name"
            label="账号名称"
            rules={[{ required: true, message: '请输入账号名称' }]}
          >
            <Input placeholder="请输入账号名称" />
          </Form.Item>
          <Form.Item
            name="type"
            label="账号类型"
            rules={[{ required: true, message: '请选择账号类型' }]}
          >
            <Select placeholder="请选择账号类型">
              <Select.Option value="main">主账号</Select.Option>
              <Select.Option value="sub">子账号</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="credentials"
            label="凭证信息"
            rules={[{ required: true, message: '请输入凭证信息' }]}
          >
            <Input.TextArea rows={4} placeholder="请输入Cookie或Token等凭证信息" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}