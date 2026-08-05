class APIFeatures {
  constructor(query, queryString) {
    this.query = query; // Mongoose query
    this.queryString = queryString; // req.query
  }

  // 🔍 Search by keyword (title + content)
  searchKeyword() {
    if (this.queryString.search) {
      const term = this.queryString.search.toLowerCase();
      this.query = this.query.find({
        $or: [
          { title: { $regex: term, $options: 'i' } },
          { content: { $regex: term, $options: 'i' } },
        ],
      });
    }
    return this;
  }

  // 🔍 Search by tag
  searchTag() {
    if (this.queryString.tag) {
      const tag = this.queryString.tag.toLowerCase();
      this.query = this.query.find({
        tags: { $regex: `^${tag}$`, $options: 'i' }, // exact match case-insensitive
      });
    }
    return this;
  }

  // 🧪 Filter: category, user, multiple tags
  filter() {
    const queryObj = { ...this.queryString };
    const excludedFields = ['page', 'limit', 'sort', 'search', 'tag'];
    excludedFields.forEach((el) => delete queryObj[el]);

    if (queryObj.tags) {
      const tagsArray = queryObj.tags.split(',').map((t) => t.toLowerCase());
      queryObj.tags = { $in: tagsArray };
    }

    this.query = this.query.find(queryObj);
    return this;
  }

  // 🔃 Sort
  sort() {
    if (this.queryString.sort) {
      const [field, order] = this.queryString.sort.split(':');
      this.query = this.query.sort({ [field]: order === 'asc' ? 1 : -1 });
    } else {
      this.query = this.query.sort({ createdAt: -1 });
    }
    return this;
  }

  // 📄 Pagination
  paginate(defaultLimit = 10) {
    const page = Number(this.queryString.page) || 1;
    const limit = Number(this.queryString.limit) || defaultLimit;
    const skip = (page - 1) * limit;

    this.query = this.query.skip(skip).limit(limit);
    return this;
  }
}

module.exports = APIFeatures;
