const { User, Policy } = require('../models');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// username = user's first name
const searchPolicy = async (req, res) => {
  try {
    const username = (req.query.username || '').trim();
    if (!username) {
      return res.status(400).json({ message: 'username is required' });
    }

    const users = await User.find({ firstName: new RegExp(`^${escapeRegex(username)}$`, 'i') }).select('_id');
    if (!users.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    const policies = await Policy.find({ userId: { $in: users.map((u) => u._id) } })
      .populate('userId', 'firstName email phoneNumber')
      .populate('policyCategoryId', 'categoryName')
      .populate('companyCollectionId', 'companyName')
      .sort({ policyStartDate: -1 });

    res.json({ count: policies.length, policies });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const policiesByUser = async (req, res) => {
  try {
    const data = await Policy.aggregate([
      { $lookup: { from: 'lobs', localField: 'policyCategoryId', foreignField: '_id', as: 'lob' } },
      { $lookup: { from: 'carriers', localField: 'companyCollectionId', foreignField: '_id', as: 'carrier' } },
      {
        $group: {
          _id: '$userId',
          totalPolicies: { $sum: 1 },
          policies: {
            $push: {
              policyNumber: '$policyNumber',
              policyStartDate: '$policyStartDate',
              policyEndDate: '$policyEndDate',
              category: { $first: '$lob.categoryName' },
              carrier: { $first: '$carrier.companyName' },
            },
          },
        },
      },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          firstName: '$user.firstName',
          email: '$user.email',
          totalPolicies: 1,
          policies: 1,
        },
      },
      { $sort: { totalPolicies: -1 } },
    ]);

    res.json({ count: data.length, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { searchPolicy, policiesByUser };
