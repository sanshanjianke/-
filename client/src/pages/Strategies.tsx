import { useEffect, useState } from 'react'
import { Table, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Tag } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { strategyApi } from '../services/api'

const strategyTypes = [
  { value: 'reply', label: '回复策略' },
  { value: 'moderation', label: '审核策略' },
  { value: 'notification', label: '通知策略' }
]

export function Strategies() {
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
      const result: any = await strategyApi.getAll({ page, pageSize })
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
      await strategyApi.create({
        ...values,
        rules: values.rules ? JSON.parse(values.rules) : {}
      })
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
      await strategyApi.delete(id)
      message.success('删除成功')
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const handleSetDefault = async (id: string) => {
    try {
      await strategyApi.setDefault(id)
      message.success('已设为默认')
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => {
        const t = strategyTypes.find(item => item.value === type)
        return t?.label || type
      }
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: '默认',
      dataIndex: 'isDefault',
      key: 'isDefault',
      render: (isDefault: boolean) => (
        <Tag color={isDefault ? 'blue' : 'default'}>
          {isDefault ? '默认' : '-'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          {!record.isDefault && (
            <Button type="link" onClick={() => handleSetDefault(record.id)}>
              设为默认
            </Button>
          )}
          <Popconfirm
            title="确定删除此策略？"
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
          添加策略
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
        title="添加策略"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="name" label="策略名称" rules={[{ required: true }]}>
            <Input placeholder="请输入策略名称" />
          </Form.Item>
          <Form.Item name="type" label="策略类型" rules={[{ required: true }]}>
            <Select options={strategyTypes} placeholder="请选择策略类型" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="请输入策略描述" />
          </Form.Item>
          <Form.Item name="rules" label="规则配置（JSON）">
            <Input.TextArea
              rows={4}
              placeholder='{"autoReply": true, "style": "friendly"}'
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}