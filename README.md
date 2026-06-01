# 复利计算器

一个用于对比不同收入、消费和投资收益假设下资产变化的静态网页工具。

## 项目功能

- 输入当前资产、年龄、退休年龄、结束年龄、年薪、年消费、投资收益率、工资增长率和消费增长率。
- 退休年龄后年薪按 0 计算，资产仍持续计算投资收益，直到结束年龄。
- 使用走势图展示资产随年龄变化。
- 支持添加多组参数，在同一张走势图中对比不同方案。
- 支持一键生成“无投资收益”方案，方便比较投资收益带来的差异。
- 显示每个方案的结束资产、总工资、总投资收益和退休后年数。
- 图表点位支持悬停查看当年资产、当年收益、当年工资和当年消费。
- 页面适配桌面端和手机端。

## 文件结构

```text
.
├── index.html   # 页面结构
├── styles.css   # 页面样式
├── app.js       # 计算逻辑和交互
└── README.md    # 项目说明
```

## 本地启动

进入项目目录：

```powershell
cd D:\Users\Administrator\Documents\复利计算器
```

启动静态服务：

```powershell
python -m http.server 4173
```

浏览器打开：

```text
http://localhost:4173
```

如果端口被占用，可以换成其他端口：

```powershell
python -m http.server 8080
```

然后打开：

```text
http://localhost:8080
```

## 部署方式

这是一个纯静态网页项目，只需要把以下文件部署到任意静态网站服务即可：

```text
index.html
styles.css
app.js
```

可部署到 GitHub Pages、Nginx、Apache、Vercel、Netlify 等静态网站平台。
