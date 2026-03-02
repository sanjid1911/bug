/**
 * controllers/dashboardController.js
 * Aggregates data for the Dashboard page — stats, charts, recent activity
 */

const mongoose = require('mongoose');
const Bug     = require('../models/Bug');
const Project = require('../models/Project');
const User    = require('../models/User');
const Version = require('../models/Version');

/**
 * GET /dashboard/stats?projectId=optional
 * Returns comprehensive dashboard data, optionally filtered to a single project.
 */
const getDashboardStats = async (req, res, next) => {
  try {
    // ── Optional project filter ───────────────────────────────────────────────
    const { projectId } = req.query;
    const projectObjId = projectId ? new mongoose.Types.ObjectId(projectId) : null;
    const bugFilter    = projectObjId ? { project: projectObjId } : {};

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
      Project.countDocuments(projectObjId ? { _id: projectObjId } : {}),
      Bug.countDocuments(bugFilter),
      User.countDocuments(),

      // 2) Bugs grouped by status
      Bug.aggregate([
        ...(projectObjId ? [{ $match: { project: projectObjId } }] : []),
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
      ]),

      // 3) Bugs grouped by priority
      Bug.aggregate([
        ...(projectObjId ? [{ $match: { project: projectObjId } }] : []),
        { $group: { _id: '$priority', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
      ]),

      // 4) Bugs per project (top 10)
      Bug.aggregate([
        ...(projectObjId ? [{ $match: { project: projectObjId } }] : []),
        { $group: { _id: '$project', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
        { $limit: 10 },
        { $lookup: { from: 'projects', localField: '_id', foreignField: '_id', as: 'project' } },
        { $unwind: '$project' },
        { $project: { _id: 0, projectTitle: '$project.projectTitle', count: 1 } },
      ]),

      // 5) Recent 8 bugs
      Bug.find(bugFilter)
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('project', 'projectTitle')
        .lean(),

      // 6) Recent 5 projects
      Project.find(projectObjId ? { _id: projectObjId } : {})
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // 7) Bug creation trend — last 30 days
      Bug.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }, ...bugFilter } },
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
        { $match: { assignedTo: { $ne: '' }, status: { $in: ['Open', 'In Progress', 'Re_Open'] }, ...bugFilter } },
        { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
        { $limit: 8 },
      ]),

      // 9) Open bugs per project
      Bug.aggregate([
        { $match: { status: { $in: ['Open', 'In Progress', 'Re_Open'] }, ...bugFilter } },
        { $group: { _id: '$project', count: { $sum: 1 } } },
        { $sort:  { count: -1 } },
        { $limit: 10 },
        { $lookup: { from: 'projects', localField: '_id', foreignField: '_id', as: 'project' } },
        { $unwind: '$project' },
        { $project: { _id: 0, projectTitle: '$project.projectTitle', count: 1 } },
      ]),

      // 10) Average bug resolution time (inProgressAt → fixedAt)
      Bug.aggregate([
        { $match: { status: { $in: ['Fixed', 'Closed'] }, ...bugFilter } },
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
        { $match: { assignedTo: { $ne: '' }, ...bugFilter } },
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
        ...(projectObjId ? [{ $match: { project: projectObjId } }] : []),
        { $group: {
            _id: null,
            totalBugs: { $sum: 1 },
            reopenedBugs: { $sum: { $cond: [{ $gt: ['$reopenCount', 0] }, 1, 0] } },
            totalReopens: { $sum: { $ifNull: ['$reopenCount', 0] } },
          }
        },
      ]),

      // 13) Top 5 ongoing bugs by duration (inProgressAt → now, or createdAt → now)
      Bug.aggregate([
        { $match: { status: { $in: ['Open', 'In Progress', 'Re_Open'] }, ...bugFilter } },
        { $addFields: {
            durationMs: {
              $cond: {
                if: { $and: [{ $ne: ['$inProgressAt', null] }, { $gt: ['$inProgressAt', new Date(0)] }] },
                then: { $subtract: [new Date(), '$inProgressAt'] },
                else: { $subtract: [new Date(), '$createdAt'] }
              }
            }
          }
        },
        { $addFields: {
            durationDays: { $max: [1, { $ceil: { $divide: ['$durationMs', 86400000] } }] }
          }
        },
        { $sort: { durationMs: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'projects', localField: 'project', foreignField: '_id', as: 'proj' } },
        { $unwind: { path: '$proj', preserveNullAndEmptyArrays: true } },
        { $project: {
            title: 1, status: 1, priority: 1, severity: 1,
            assignedToName: { $cond: { if: { $and: [{ $ne: ['$assignedTo', null] }, { $ne: ['$assignedTo', ''] }] }, then: '$assignedTo', else: 'Unassigned' } },
            projectTitle: '$proj.projectTitle',
            project: '$proj._id',
            durationMs: 1, durationDays: 1, createdAt: 1, inProgressAt: 1,
          }
        },
      ]),

      // 14) Bugs by severity
      Bug.aggregate([
        ...(projectObjId ? [{ $match: { project: projectObjId } }] : []),
        { $group: { _id: '$severity', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // 15) Project overview with version breakdown + auto-deactivation
      (async () => {
        const projects = projectObjId
          ? await Project.find({ _id: projectObjId }).lean()
          : await Project.find().lean();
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

          // Version-wise bug breakdown + auto-deactivation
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
            const vCounts = vBugs[0] || { total: 0, open: 0, fixed: 0, closed: 0 };

            // Auto-deactivate version if ALL bugs on it are Closed
            let versionStatus = ver.status;
            if (vCounts.total > 0 && vCounts.closed === vCounts.total) {
              versionStatus = 'Archived';
              if (ver.status !== 'Archived') {
                await Version.findByIdAndUpdate(ver._id, { status: 'Archived' });
              }
            } else if (vCounts.total > 0 && vCounts.closed < vCounts.total && ver.status === 'Archived') {
              // Re-activate if bugs were re-opened
              versionStatus = 'Active';
              await Version.findByIdAndUpdate(ver._id, { status: 'Active' });
            }

            versionBreakdown.push({
              versionId: ver._id,
              versionName: ver.versionName,
              status: versionStatus,
              bugCount: vCounts.total,
              open: vCounts.open,
              fixed: vCounts.fixed,
              closed: vCounts.closed,
            });
          }

          result.push({
            projectTitle: proj.projectTitle,
            projectId: proj._id,
            status: proj.status,
            totalBugs: counts.total,
            open: counts.open,
            fixed: counts.fixed,
            closed: counts.closed,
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
