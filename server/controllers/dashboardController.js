/**
 * controllers/dashboardController.js
 * Aggregates data for the Dashboard page — stats, charts, recent activity
 */

const Bug     = require('../models/Bug');
const Project = require('../models/Project');
const User    = require('../models/User');
const Version = require('../models/Version');

/**
 * GET /dashboard/stats
 * Returns comprehensive dashboard data:
 *  - summary counts
 *  - bugs by status / priority / project
 *  - recent bugs & projects
 *  - bug trend over last 30 days
 *  - top assignees
 */
const getDashboardStats = async (req, res, next) => {
  try {
    // ── Parallel aggregation queries ──────────────────────────────────────────
    const [
      totalProjects,
      totalBugs,
      totalUsers,
      bugsByStatus,
      bugsByPriority,
      bugsPerProject,
      recentBugs,
      recentProjects,
      bugTrend,
      topAssignees,
      openBugsPerProject,
      avgResolutionResult,
      developerBugCount,
      reopenResult,
      ongoingLeaderboard,
      bugsBySeverity,
      projectVersionStats,
    ] = await Promise.all([

      // 1) Total counts
      Project.countDocuments(),
      Bug.countDocuments(),
      User.countDocuments(),

      // 2) Bugs grouped by status
      Bug.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
      ]),

      // 3) Bugs grouped by priority
      Bug.aggregate([
        { $group: { _id: '$priority', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
      ]),

      // 4) Bugs per project (top 10)
      Bug.aggregate([
        { $group: { _id: '$project', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
        { $limit: 10 },
        { $lookup: { from: 'projects', localField: '_id', foreignField: '_id', as: 'project' } },
        { $unwind: '$project' },
        { $project: { _id: 0, projectTitle: '$project.projectTitle', count: 1 } },
      ]),

      // 5) Recent 8 bugs
      Bug.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('project', 'projectTitle')
        .lean(),

      // 6) Recent 5 projects
      Project.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // 7) Bug creation trend — last 30 days
      Bug.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // 8) Top assignees by open bug count
      Bug.aggregate([
        { $match: { assignedTo: { $ne: '' }, status: { $in: ['Open', 'In Progress', 'Re_Open'] } } },
        { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
        { $limit: 8 },
      ]),

      // 9) Open bugs per project
      Bug.aggregate([
        { $match: { status: { $in: ['Open', 'In Progress', 'Re_Open'] } } },
        { $group: { _id: '$project', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
        { $limit: 10 },
        { $lookup: { from: 'projects', localField: '_id', foreignField: '_id', as: 'project' } },
        { $unwind: '$project' },
        { $project: { _id: 0, projectTitle: '$project.projectTitle', count: 1 } },
      ]),

      // 10) Average bug resolution time (using fixedAt if available, else updatedAt)
      Bug.aggregate([
        { $match: { status: { $in: ['Fixed', 'Closed'] } } },
        { $project: {
            resolutionMs: {
              $subtract: [
                { $ifNull: ['$fixedAt', '$updatedAt'] },
                { $ifNull: ['$inProgressAt', '$createdAt'] }
              ]
            }
          }
        },
        { $group: { _id: null, avgMs: { $avg: '$resolutionMs' } } },
      ]),

      // 11) Developer-wise total bug count (all statuses)
      Bug.aggregate([
        { $match: { assignedTo: { $ne: '' } } },
        {
          $group: {
            _id: '$assignedTo',
            total: { $sum: 1 },
            open: { $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress', 'Re_Open']] }, 1, 0] } },
            resolved: { $sum: { $cond: [{ $in: ['$status', ['Fixed', 'Closed']] }, 1, 0] } },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 10 },
      ]),

      // 12) Reopen rate: count of bugs that have been reopened
      Bug.aggregate([
        { $group: {
            _id: null,
            totalBugs: { $sum: 1 },
            reopenedBugs: { $sum: { $cond: [{ $gt: ['$reopenCount', 0] }, 1, 0] } },
            totalReopens: { $sum: { $ifNull: ['$reopenCount', 0] } },
          }
        },
      ]),

      // 13) Top 5 ongoing bugs by duration (longest open)
      Bug.aggregate([
        { $match: { status: { $in: ['Open', 'In Progress', 'Re_Open'] } } },
        { $project: {
            title: 1, status: 1, priority: 1, severity: 1, assignedTo: 1, project: 1,
            durationMs: { $subtract: [new Date(), '$createdAt'] },
            createdAt: 1,
          }
        },
        { $sort: { durationMs: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'projects', localField: 'project', foreignField: '_id', as: 'proj' } },
        { $unwind: { path: '$proj', preserveNullAndEmptyArrays: true } },
        { $project: {
            title: 1, status: 1, priority: 1, severity: 1, assignedTo: 1,
            projectTitle: '$proj.projectTitle',
            durationMs: 1, createdAt: 1,
          }
        },
      ]),

      // 14) Bugs by severity
      Bug.aggregate([
        { $group: { _id: '$severity', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // 15) Project overview with version breakdown
      (async () => {
        const projects = await Project.find().lean();
        const result = [];
        for (const proj of projects.slice(0, 10)) {
          const versions = await Version.find({ project: proj._id }).lean();
          const bugCounts = await Bug.aggregate([
            { $match: { project: proj._id } },
            { $group: {
                _id: null,
                total: { $sum: 1 },
                open: { $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress', 'Re_Open']] }, 1, 0] } },
                fixed: { $sum: { $cond: [{ $eq: ['$status', 'Fixed'] }, 1, 0] } },
                closed: { $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] } },
              }
            },
          ]);
          const counts = bugCounts[0] || { total: 0, open: 0, fixed: 0, closed: 0 };

          // Version-wise bug breakdown
          const versionBreakdown = [];
          for (const ver of versions) {
            const vBugs = await Bug.aggregate([
              { $match: { project: proj._id, version: ver._id } },
              { $group: {
                  _id: null,
                  total: { $sum: 1 },
                  open: { $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress', 'Re_Open']] }, 1, 0] } },
                  fixed: { $sum: { $cond: [{ $eq: ['$status', 'Fixed'] }, 1, 0] } },
                  closed: { $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] } },
                }
              },
            ]);
            versionBreakdown.push({
              versionName: ver.versionName,
              status: ver.status,
              ...(vBugs[0] || { total: 0, open: 0, fixed: 0, closed: 0 }),
            });
          }

          result.push({
            projectTitle: proj.projectTitle,
            projectId: proj.projectId,
            status: proj.status,
            ...counts,
            versions: versionBreakdown,
          });
        }
        return result;
      })(),
    ]);

    // ── Derived stats ─────────────────────────────────────────────────────────
    const openBugs   = bugsByStatus.find(s => s._id === 'Open')?.count        || 0;
    const fixedBugs  = bugsByStatus.find(s => s._id === 'Fixed')?.count       || 0;
    const closedBugs = bugsByStatus.find(s => s._id === 'Closed')?.count      || 0;
    const inProgress = bugsByStatus.find(s => s._id === 'In Progress')?.count || 0;
    const reOpenBugs = bugsByStatus.find(s => s._id === 'Re_Open')?.count     || 0;
    const resolvedRate = totalBugs > 0
      ? Math.round(((fixedBugs + closedBugs) / totalBugs) * 100)
      : 0;

    // Average resolution time in hours
    const avgResolutionMs = avgResolutionResult[0]?.avgMs || 0;
    const avgResolutionHours = avgResolutionMs > 0
      ? Math.round(avgResolutionMs / (1000 * 60 * 60) * 10) / 10
      : 0;

    // Reopen rate
    const reopenData = reopenResult[0] || { totalBugs: 0, reopenedBugs: 0, totalReopens: 0 };
    const reopenRate = reopenData.totalBugs > 0
      ? Math.round((reopenData.reopenedBugs / reopenData.totalBugs) * 100 * 10) / 10
      : 0;

    res.json({
      success: true,
      data: {
        summary: {
          totalProjects,
          totalBugs,
          totalUsers,
          openBugs,
          inProgress,
          fixedBugs,
          closedBugs,
          reOpenBugs,
          resolvedRate,
          avgResolutionHours,
          reopenRate,
        },
        bugsByStatus,
        bugsByPriority,
        bugsBySeverity,
        bugsPerProject,
        recentBugs,
        recentProjects,
        bugTrend,
        topAssignees,
        openBugsPerProject,
        developerBugCount,
        ongoingLeaderboard,
        projectVersionStats,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /dashboard/notifications
 * Returns notifications for the current user:
 *  - Bugs assigned to them
 *  - Projects where they are a team leader or employee
 */
const getNotifications = async (req, res, next) => {
  try {
    const userName = req.user.name;

    const [assignedBugs, assignedProjects] = await Promise.all([
      // Bugs assigned to this user that are still open/in-progress
      Bug.find({ assignedTo: userName, status: { $in: ['Open', 'In Progress'] } })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate('project', 'projectTitle')
        .lean(),

      // Projects where user is team leader or employee
      Project.find({
        $or: [
          { teamLeaders: userName },
          { assignedEmployee: userName },
        ],
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    // Build notification items
    const notifications = [];

    assignedBugs.forEach(bug => {
      notifications.push({
        id: 'bug-' + bug._id,
        type: 'bug',
        title: `Bug assigned: ${bug.title}`,
        detail: `Project: ${bug.project?.projectTitle || 'Unknown'} · Status: ${bug.status} · Priority: ${bug.priority}`,
        priority: bug.priority,
        status: bug.status,
        projectId: bug.project?._id || null,
        createdAt: bug.createdAt,
      });
    });

    assignedProjects.forEach(proj => {
      const role = (proj.teamLeaders || []).includes(userName) ? 'Team Leader' : 'Employee';
      notifications.push({
        id: 'proj-' + proj._id,
        type: 'project',
        title: `Assigned as ${role}: ${proj.projectTitle}`,
        detail: `${proj.teamLeaders?.length || 0} leader(s) · ${proj.assignedEmployee?.length || 0} member(s)`,
        projectId: proj._id,
        createdAt: proj.createdAt,
      });
    });

    // Sort all by date descending
    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ success: true, data: notifications });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats, getNotifications };
