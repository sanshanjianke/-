import { useEffect, useState } from 'react'
import { Table, Card, Tag, Space, Button, message, Popconfirm } from 'antd'
import { DeleteOutlined, RobotOutlined } from '@ant-design/icons'
import { commentApi } from '../services/api'

const sentimentMap: Record<string, { color: string; text: string }> = {
  positive: { color: 'success', text: '正面' },
  neutral: { color: 'default', text: '中性' },
  negative: { color: 'error', text: '负面' }
}

const riskMap: Record<string, { color: string; text: string }> = {
  low: { color: 'success', text: '低' },
  medium: { color: 'warning', text: '中' },
  high: { color: 'error', text: '高' }
}

export function Comments() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const fetchData = async () => {
    setLoading(true)
    try {
      const result: any = await commentApi.getAll({ page, pageSize })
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

  const handleDelete = async (id: string) => {
    try {
      await commentApi.delete(id)
      message.success('删除成功')
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const handleAnalyze = async (_id: string) => {
    message.info('AI分析功能开发中...')
  }

  const columns = [
    {
      title: '作者',
      dataIndex: 'authorName',
      key: 'authorName',
      width: 120
    },
    {
      title: '内容',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
      width: 300
    },
    {
      title: '情感',
      dataIndex: 'sentiment',
      key: 'sentiment',
      width: 80,
      render: (sentiment: string) => {
        const s = sentimentMap[sentiment]
        return s ? <Tag color={s.color}>{s.text}</Tag> : '-'
      }
    },
    {
      title: '风险',
      dataIndex: 'riskLevel',
      key: 'riskLevel',
      width: 80,
      render: (risk: string) => {
        const r = riskMap[risk]
        return r ? <Tag color={r.color}>{r.text}</Tag> : '-'
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: string) => (
        <Tag color={status === 'pending' ? 'processing' : 'default'}>
          {status === 'pending' ? '待处理' : '已处理'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: string) => new Date(date).toLocaleString()
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<RobotOutlined />}
            onClick={() => handleAnalyze(record.id)}
          >
            分析
          </Button>
          <Popconfirm
            title="确定删除此评论？"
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
      <Card title="评论列表">
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1000 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            onChange: (p, ps) => { setPage(p); setPageSize(ps) }
          }}
        />
      </Card>
    </div>
  )
}