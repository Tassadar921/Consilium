import { HttpContext } from '@adonisjs/core/http';
import { BaseSerializer } from '@adonisjs/core/transformers';
class ApiSerializer extends BaseSerializer {
    wrap = 'data';
    definePaginationMetaData(metaData) {
        if (!this.isLucidPaginatorMetaData(metaData)) {
            throw new Error('Invalid pagination metadata. Expected metadata to contain Lucid pagination keys');
        }
        return metaData;
    }
}
const serializer = new ApiSerializer();
const serialize = serializer.serialize.bind(serializer);
serialize.withoutWrapping = serializer.serializeWithoutWrapping.bind(serializer);
HttpContext.instanceProperty('serialize', serialize);
