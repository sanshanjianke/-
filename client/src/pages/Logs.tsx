import { useEffect, useState } from 'react'
import { Table, Card, Tag, Space, Button, message, Statistic, Row, Col } from 'antd'
import { DeleteOutlined, ReloadOutlined } from '@ant-design/icons'
import { logApi } from '../services/api'

const levelMap: Record<string, { color: string }> = {
  error: { color: 'error' },
  warn: { color: 'warning' },
  info: { color: 'processing' },
  debug: { color: 'default' }
}

export function Logs() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [stats, setStats] = useState({ total: 0, byLevel: {}, byType: {} })

  const fetchData = async () => {
    setLoading(true)
    try {
      const [result, statsResult]: any[] = await Promise.all([
        logApi.getAll({ page, pageSize }),
        logApi.getStats(7)
      ])
      setData(result.data || [])
      setTotal(result.total || 0)
      setStats(statsResult)
    } catch (error: any) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [page, pageSize])

  const handleCleanup = async () => {
    try {
      const result: any = await logApi.cleanup(30)
      message.success(`已清理 ${result.deletedCount} 条日志`)
      fetchData()
    } catch (error: any) {
      message.error(error.message)
    }
  }

  const columns = [
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: string) => new Date(date).toLocaleString()
    },
    {
      title: '级别',
      dataIndex: 'level',
      key: 'level',
      width: 80,
      render: (level: string) => {
        const l = levelMap[level] || { color: 'default' }
        return <Tag color={l.color}>{level.toUpperCase()}</Tag>
      }
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100
    },
    {
      title: '消息',
      dataIndex: 'message',
      key: 'message',
      ellipsis: true
    }
  ]

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic title="总日志数(7天)" value={stats.total} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic
              title="错误数"
              value={(stats.byLevel as any)?.error || 0}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic
              title="警告数"
              value={(stats.byLevel as any)?.warn || 0}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic
              title="信息数"
              value={(stats.byLevel as any)?.info || 0}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="操作日志"
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchData}>
              刷新
            </Button>
            <Button danger icon={<DeleteOutlined />} onClick={handleCleanup}>
              清理30天前日志
            </Button>
          </Space>
        }
      >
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
      </Card>
    </div>
  )
}