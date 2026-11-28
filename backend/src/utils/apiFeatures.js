// Thin query-builder around a Mongoose query, driven by req.query.
// Chainable: apiFeatures(Model.find(baseFilter), req.query).filter().sort().paginate()
class ApiFeatures {
  constructor(query, queryString) {
    this.query = query;
    this.queryString = queryString;
  }

  // Mongoose's Query#find(conditions) merges into any conditions already set
  // by the caller's initial Model.find(baseFilter), so this layers on top of
  // whatever category/status/etc. filtering the controller already applied.
  filter() {
    const { minPrice, maxPrice } = this.queryString;

    if (minPrice || maxPrice) {
      const priceFilter = {};
      if (minPrice) priceFilter.$gte = Number(minPrice);
      if (maxPrice) priceFilter.$lte = Number(maxPrice);
      this.query = this.query.find({ pricePerDay: priceFilter });
    }

    return this;
  }

  sort() {
    const sortMap = {
      price_asc: 'pricePerDay',
      price_desc: '-pricePerDay',
      newest: '-createdAt',
      rating: '-averageRating',
    };
    const sortBy = sortMap[this.queryString.sort] || '-createdAt';
    this.query = this.query.sort(sortBy);
    return this;
  }

  async paginate() {
    const page = Math.max(Number(this.queryString.page) || 1, 1);
    const limit = Math.min(Number(this.queryString.limit) || 12, 50);
    const skip = (page - 1) * limit;

    const total = await this.query.model.countDocuments(this.query.getFilter());
    this.query = this.query.skip(skip).limit(limit);

    return { page, limit, total, totalPages: Math.ceil(total / limit) };
  }
}

module.exports = ApiFeatures;
