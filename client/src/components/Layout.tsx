import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Layout as AntLayout, Menu, theme } from 'antd'
import {
  DashboardOutlined,
  UserOutlined,
  FileTextOutlined,
  CommentOutlined,
  RobotOutlined,
  SettingOutlined,
  SafetyOutlined,
  FileSearchOutlined
} from '@ant-design/icons'

const { Header, Sider, Content } = AntLayout

const menuItems = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '仪表盘' },
  { key: '/accounts', icon: <UserOutlined />, label: '账号管理' },
  { key: '/contents', icon: <FileTextOutlined />, label: '监控内容' },
  { key: '/comments', icon: <CommentOutlined />, label: '评论管理' },
  { key: '/ai', icon: <RobotOutlined />, label: 'AI配置' },
  { key: '/strategies', icon: <SettingOutlined />, label: '策略配置' },
  { key: '/whitelist', icon: <SafetyOutlined />, label: '白名单' },
  { key: '/logs', icon: <FileSearchOutlined />, label: '操作日志' },
]

export function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { token: { colorBgContainer, borderRadiusLG } } = theme.useToken()

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="light"
      >
        <div style={{
          height: 32,
          margin: 16,
          background: 'linear-gradient(135deg, #1890ff 0%, #722ed1 100%)',
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: collapsed ? 14 : 16
        }}>
          {collapsed ? 'CM' : '评论管理'}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
        />
      </Sider>
      <AntLayout>
        <Header style={{
          padding: '0 24px',
          background: colorBgContainer,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #f0f0f0'
        }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>
            {menuItems.find(item => item.key === location.pathname)?.label || '评论区智能管理系统'}
          </h2>
        </Header>
        <Content style={{
          margin: '24px',
          padding: 24,
          background: colorBgContainer,
          borderRadius: borderRadiusLG,
          minHeight: 280,
          overflow: 'auto'
        }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  )
}