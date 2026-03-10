import { useEffect, useState } from 'react'
import { Card, Row, Col, Statistic, Spin } from 'antd'
import {
  UserOutlined,
  FileTextOutlined,
  CommentOutlined,
  RobotOutlined
} from '@ant-design/icons'
import { accountApi, contentApi, commentApi, aiApi } from '../services/api'

export function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    accounts: 0,
    contents: 0,
    comments: 0,
    aiConfigs: 0
  })

  useEffect(() => {
    async function fetchStats() {
      try {
        const [accounts, contents, comments, aiConfigs] = await Promise.all([
          accountApi.getAll(),
          contentApi.getAll(),
          commentApi.getAll(),
          aiApi.getAll()
        ]) as any[]
        setStats({
          accounts: accounts.total || 0,
          contents: contents.total || 0,
          comments: comments.total || 0,
          aiConfigs: aiConfigs.total || 0
        })
      } catch (error) {
        console.error('Failed to fetch stats:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <Spin size="large" />
      </div>
    )
  }

  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="账号数量"
              value={stats.accounts}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="监控内容"
              value={stats.contents}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="评论数量"
              value={stats.comments}
              prefix={<CommentOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="AI配置"
              value={stats.aiConfigs}
              prefix={<RobotOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title="快速开始" style={{ marginTop: 16 }}>
        <p>欢迎使用评论区智能管理系统！</p>
        <ol style={{ paddingLeft: 20 }}>
          <li>在 <strong>AI配置</strong> 页面添加 AI 模型配置</li>
          <li>在 <strong>账号管理</strong> 页面添加平台账号</li>
          <li>在 <strong>监控内容</strong> 页面添加要监控的内容</li>
          <li>配置 <strong>策略</strong> 自动处理评论</li>
        </ol>
      </Card>
    </div>
  )
}